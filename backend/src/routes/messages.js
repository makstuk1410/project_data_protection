const express = require("express");
const auth = require("../middleware/auth");
const db = require("../db");
const { encrypt, decrypt, sign, verify } = require("../utils/crypto");
const multer = require("multer");
const upload = multer();
const { encryptBuffer, decryptBuffer } = require("../utils/fileCrypto");


const router = express.Router();

/* =========================
   SEND MESSAGE
========================= */
router.post("/send", auth, (req, res) => {
    const { receiverId, receiverEmail, content } = req.body;

    const performInsert = (toId) => {
        const encrypted = encrypt(content);
        const signature = sign(encrypted.encrypted);

        db.run(
            `
  INSERT INTO messages
  (sender_id, receiver_id, encrypted_content, iv, auth_tag, signature)
  VALUES (?, ?, ?, ?, ?, ?)
  `,
            [
                req.userId,
                toId,
                encrypted.encrypted,
                encrypted.iv,
                encrypted.authTag,
                signature,
            ],
            function (err) {
                if (err) return res.status(500).json({ error: "Błąd zapisu" });
                res.json({ message: "Wysłano (zaszyfrowane)", id: this.lastID });
            }
        );
    };

    if (receiverEmail) {
        db.get("SELECT id FROM users WHERE email = ?", [receiverEmail], (err, user) => {
            if (!user) return res.status(400).json({ error: "Nie znaleziono odbiorcy" });
            performInsert(user.id);
        });
    } else if (receiverId) {
        performInsert(receiverId);
    } else {
        res.status(400).json({ error: "Brak odbiorcy" });
    }
});

/* =========================
   READ MESSAGE
========================= */
router.post("/read/:id", auth, (req, res) => {
    const messageId = req.params.id;

    db.run(
        `
    UPDATE messages
    SET is_read = 1
    WHERE id = ? AND receiver_id = ?
    `,
        [messageId, req.userId],
        () => res.json({ message: "Oznaczono jako przeczytane" })
    );
});

/* =========================
   DELETE MESSAGE
========================= */
router.delete("/:id", auth, (req, res) => {
    const messageId = req.params.id;

    db.run(
        `
    DELETE FROM messages
    WHERE id = ? AND receiver_id = ?
    `,
        [messageId, req.userId],
        () => res.json({ message: "Usunięto" })
    );
});


router.post(
    "/:id/attachment",
    auth,
    upload.single("file"),
    (req, res) => {
        const messageId = req.params.id;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: "Brak pliku" });
        }

        const encrypted = encryptBuffer(file.buffer);

        db.run(
            `
      INSERT INTO attachments
      (message_id, filename, encrypted_data, iv, auth_tag)
      VALUES (?, ?, ?, ?, ?)
      `,
            [
                messageId,
                file.originalname,
                encrypted.encrypted,
                encrypted.iv,
                encrypted.authTag,
            ],
            () => res.json({ message: "Załącznik zapisany (zaszyfrowany)" })
        );
    }
);

router.get("/attachment/:id", auth, (req, res) => {
    const attachmentId = req.params.id;
    const userId = req.userId;


    db.get(
        `
    SELECT 
      a.filename,
      a.encrypted_data,
      a.iv,
      a.auth_tag
    FROM attachments a
    JOIN messages m ON a.message_id = m.id
    WHERE a.id = ?
      AND (m.sender_id = ? OR m.receiver_id = ?)
    `,
        [attachmentId, userId, userId],
        (err, file) => {
            if (!file) {
                return res.status(403).json({ error: "Brak dostępu do załącznika" });
            }

            const decrypted = decryptBuffer(
                file.encrypted_data,
                file.iv,
                file.auth_tag
            );

            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${file.filename}"`
            );

            res.send(decrypted);
        }
    );
});




router.get("/inbox", auth, (req, res) => {
    db.all(
        `
    SELECT id, sender_id, encrypted_content, iv, auth_tag, signature, is_read
    FROM messages
    WHERE receiver_id = ?
    `,
        [req.userId],
        (err, rows) => {
            const messages = rows.map((msg) => {
                const valid = verify(msg.encrypted_content, msg.signature);

                // If verification fails mark the message as compromised by overwriting
                // the signature field with a recognizable marker. This reuses the
                // existing `signature` column (minimal schema change) while ensuring
                // we record that integrity verification failed.
                if (!valid) {
                    db.run("UPDATE messages SET signature = ? WHERE id = ?", ["INVALID", msg.id]);
                }

                return {
                    id: msg.id,
                    sender_id: msg.sender_id,
                    content: valid
                        ? decrypt(msg.encrypted_content, msg.iv, msg.auth_tag)
                        : "[NARUSZONA INTEGRALNOŚĆ]",
                    is_read: msg.is_read,
                };
            });

            res.json(messages);
        }
    );
});
module.exports = router;
