const express = require("express");
const axios = require("axios");
const { PDFDocument } = require("pdf-lib");
const fs = require("fs");
const path = require("path");
const app = express();
app.use(express.json());
// Cria a pasta pdfs se não existir
const pdfFolder = path.join(__dirname, "pdfs");
if (!fs.existsSync(pdfFolder)) {
  fs.mkdirSync(pdfFolder);
}
app.post("/convert-image-pdf", async (req, res) => {
  try {
    const { imageUrl, fileName } = req.body;
    if (!imageUrl) return res.status(400).json({ error: "Envie a propriedade imageUrl no body" });
    // Faz download da imagem
    const response = await axios.get(imageUrl, { responseType: "arraybuffer" });
    const imageBytes = Buffer.from(response.data, "binary");
    const contentType = response.headers["content-type"];
    // Cria PDF
    const pdfDoc = await PDFDocument.create();
    let imageEmbed;
    if (contentType.includes("jpeg") || contentType.includes("jpg")) {
      imageEmbed = await pdfDoc.embedJpg(imageBytes);
    } else if (contentType.includes("png")) {
      imageEmbed = await pdfDoc.embedPng(imageBytes);
    } else {
      return res.status(400).json({ error: "Formato de imagem não suportado" });
    }
    const { width, height } = imageEmbed.scale(1);
    const page = pdfDoc.addPage([width, height]);
    page.drawImage(imageEmbed, { x: 0, y: 0, width, height });
    const pdfBytes = await pdfDoc.save();
    // Salva o PDF na pasta pdfs
    const safeFileName = fileName ? fileName.replace(/[^a-z0-9_\-]/gi, "_") : "convertido";
    const pdfPath = path.join(pdfFolder, `${safeFileName}.pdf`);
    fs.writeFileSync(pdfPath, pdfBytes);
    res.json({ message: "PDF salvo com sucesso", path: pdfPath });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao converter imagem para PDF" });
  }
});
app.listen(3000, () => console.log("Servidor rodando em http://localhost:3000"));