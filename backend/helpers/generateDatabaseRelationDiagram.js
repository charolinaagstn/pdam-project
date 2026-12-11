const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");

const width = 1800;
const height = 1550;
const canvas = createCanvas(width, height);
const ctx = canvas.getContext("2d");

const colors = {
  navy: "#123B63",
  blue: "#1F6EAA",
  paleBlue: "#EAF4FB",
  line: "#A9C7DA",
  text: "#213547",
  muted: "#5F7485",
  white: "#FFFFFF",
  background: "#F5F9FC",
  pk: "#FFF2C8",
  fk: "#E8F7ED",
};

function roundedRect(x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

function drawTable({ x, y, w, title, fields }) {
  const headerHeight = 92;
  const rowHeight = 58;
  const h = headerHeight + fields.length * rowHeight;

  ctx.save();
  ctx.shadowColor = "rgba(18, 59, 99, 0.14)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundedRect(x, y, w, h, 20);
  ctx.fillStyle = colors.white;
  ctx.fill();
  ctx.restore();

  roundedRect(x, y, w, headerHeight, 20);
  ctx.fillStyle = colors.navy;
  ctx.fill();
  ctx.fillRect(x, y + headerHeight - 20, w, 20);

  ctx.fillStyle = colors.white;
  ctx.font = "bold 31px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + w / 2, y + headerHeight / 2);

  fields.forEach((field, index) => {
    const rowY = y + headerHeight + index * rowHeight;

    if (field.key === "PK") {
      ctx.fillStyle = colors.pk;
      ctx.fillRect(x, rowY, w, rowHeight);
    } else if (field.key === "FK") {
      ctx.fillStyle = colors.fk;
      ctx.fillRect(x, rowY, w, rowHeight);
    } else if (index % 2 === 1) {
      ctx.fillStyle = colors.background;
      ctx.fillRect(x, rowY, w, rowHeight);
    }

    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, rowY);
    ctx.lineTo(x + w, rowY);
    ctx.stroke();

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = field.key ? "bold 22px Arial" : "22px Arial";
    ctx.fillStyle = field.key === "PK" ? "#986D00" : field.key === "FK" ? "#237A43" : colors.text;
    ctx.fillText(field.key || "", x + 28, rowY + rowHeight / 2);

    ctx.font = field.key ? "bold 22px Arial" : "22px Arial";
    ctx.fillStyle = colors.text;
    ctx.fillText(field.name, x + 105, rowY + rowHeight / 2);

    ctx.textAlign = "right";
    ctx.font = "20px Arial";
    ctx.fillStyle = colors.muted;
    ctx.fillText(field.type, x + w - 28, rowY + rowHeight / 2);
  });

  roundedRect(x, y, w, h, 20);
  ctx.strokeStyle = colors.navy;
  ctx.lineWidth = 3;
  ctx.stroke();

  return { x, y, w, h };
}

function drawRelation(leftTable, rightTable) {
  const lineStart = leftTable.x + leftTable.w / 2;
  const lineEnd = rightTable.x + rightTable.w / 2;
  const y = 1120;

  ctx.strokeStyle = colors.blue;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineStart, leftTable.y + leftTable.h);
  ctx.lineTo(lineStart, y);
  ctx.lineTo(lineEnd, y);
  ctx.lineTo(lineEnd, rightTable.y + rightTable.h);
  ctx.stroke();

  ctx.fillStyle = colors.blue;
  ctx.beginPath();
  ctx.arc(lineStart, y, 8, 0, Math.PI * 2);
  ctx.arc(lineEnd, y, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.navy;
  ctx.font = "bold 42px Arial";
  ctx.textAlign = "center";
  ctx.fillText("1", lineStart + 28, y - 38);
  ctx.fillText("N", lineEnd - 28, y - 38);

  const label = "pelanggan.id  →  pengiriman.pelanggan_id";
  ctx.font = "bold 21px Arial";
  const labelWidth = ctx.measureText(label).width + 54;
  roundedRect((width - labelWidth) / 2, y + 32, labelWidth, 52, 26);
  ctx.fillStyle = colors.paleBlue;
  ctx.fill();
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = colors.blue;
  ctx.textBaseline = "middle";
  ctx.fillText(label, width / 2, y + 58);
}

ctx.fillStyle = colors.background;
ctx.fillRect(0, 0, width, height);

ctx.fillStyle = colors.navy;
ctx.font = "bold 46px Arial";
ctx.textAlign = "center";
ctx.textBaseline = "middle";
ctx.fillText("RELASI DATABASE AKTUAL", width / 2, 80);

ctx.fillStyle = colors.muted;
ctx.font = "23px Arial";
ctx.fillText(
  "Sistem Monitoring dan Pengiriman Notifikasi Tunggakan Pelanggan PDAM Tirta Musi",
  width / 2,
  132,
);

ctx.strokeStyle = colors.blue;
ctx.lineWidth = 5;
ctx.beginPath();
ctx.moveTo(470, 175);
ctx.lineTo(1330, 175);
ctx.stroke();

const pelanggan = drawTable({
  x: 90,
  y: 245,
  w: 690,
  title: "pelanggan",
  fields: [
    { key: "PK", name: "id", type: "INTEGER" },
    { name: "id_pelanggan", type: "TEXT" },
    { name: "no_pelanggan", type: "TEXT" },
    { name: "nama", type: "TEXT" },
    { name: "alamat", type: "TEXT" },
    { name: "bulan", type: "INTEGER" },
    { name: "tagihan", type: "INTEGER" },
    { name: "denda", type: "INTEGER" },
    { name: "total", type: "INTEGER" },
    { name: "hp", type: "TEXT" },
    { name: "created_at", type: "DATETIME" },
  ],
});

const pengiriman = drawTable({
  x: 1020,
  y: 360,
  w: 690,
  title: "pengiriman",
  fields: [
    { key: "PK", name: "id", type: "INTEGER" },
    { key: "FK", name: "pelanggan_id", type: "INTEGER" },
    { name: "nama", type: "TEXT" },
    { name: "hp", type: "TEXT" },
    { name: "status", type: "TEXT" },
    { name: "tanggal", type: "DATETIME" },
    { name: "keterangan_gagal", type: "TEXT" },
  ],
});

drawRelation(pelanggan, pengiriman);

roundedRect(370, 1345, 1060, 110, 18);
ctx.fillStyle = colors.white;
ctx.fill();
ctx.strokeStyle = colors.line;
ctx.lineWidth = 2;
ctx.stroke();

ctx.fillStyle = colors.text;
ctx.textAlign = "center";
ctx.font = "bold 23px Arial";
ctx.fillText("Relasi One-to-Many (1 : N)", width / 2, 1382);
ctx.font = "20px Arial";
ctx.fillStyle = colors.muted;
ctx.fillText(
  "Satu pelanggan dapat memiliki banyak riwayat pengiriman notifikasi WhatsApp.",
  width / 2,
  1424,
);

const outputPath = path.resolve(__dirname, "../../RELASI_DATABASE_AKTUAL.png");
fs.writeFileSync(outputPath, canvas.toBuffer("image/png"));
console.log(outputPath);
