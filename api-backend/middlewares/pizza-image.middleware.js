import multer from "multer";

const carga = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 5 }
}).single("imagen");

const firmas = {
  "image/jpeg": buffer => buffer.length >= 3 && buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  "image/png": buffer => buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": buffer => buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP"
};

export const validarImagenPizza = (req, res, next) => {
  if (!req.is("multipart/form-data")) return next();
  carga(req, res, error => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "La imagen debe pesar como máximo 3 MB" });
      return res.status(400).json({ error: "No se pudo procesar la imagen" });
    }
    if (req.file && (!firmas[req.file.mimetype] || !firmas[req.file.mimetype](req.file.buffer))) {
      return res.status(400).json({ error: "La imagen debe ser JPEG, PNG o WebP" });
    }
    return next();
  });
};
