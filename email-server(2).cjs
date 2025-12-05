// server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Setup Nodemailer with Gmail
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

// Health check
app.get("/", (req, res) => {
  res.send("Krishi milestone email backend is running.");
});

// Endpoint your frontend calls
app.post("/milestone-email", async (req, res) => {
  try {
    const { email, profit, date } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Missing 'email' field" });
    }

    const safeProfit =
      typeof profit === "number" ? profit : Number(profit) || 0;
    const safeDate =
      typeof date === "string" && date.length > 0
        ? date
        : new Date().toISOString().slice(0, 10);

    const subject = "অভিনন্দন! আজকে ১ লক্ষ টাকার বেশি লাভ করেছেন 🎉";

    const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #111827;">
        <h1 style="font-size: 22px; color: #16a34a; margin-bottom: 12px;">
          কৃষি বন্ধু ২.০ থেকে আন্তরিক অভিনন্দন 🎉
        </h1>
        <p style="margin: 8px 0;">
          প্রিয় কৃষক,
        </p>
        <p style="margin: 8px 0;">
          <strong>${safeDate}</strong> তারিখে আপনার নেট প্রফিট <strong>${safeProfit.toLocaleString(
            "bn-BD"
          )}</strong> টাকা হয়েছে।
          অর্থাৎ আজকে আপনি <strong>১ লক্ষ টাকার বেশি</strong> লাভের বিশেষ মাইলস্টোন স্পর্শ করেছেন!
        </p>
        <p style="margin: 8px 0;">
          এই সাফল্য আপনার পরিশ্রম, পরিকল্পনা আর সঠিক সিদ্ধান্তের ফল। কৃষি বন্ধু ২.০ আপনার পাশে আছে যেন
          প্রতিদিনের হিসাব, বিশ্লেষণ আর পরিকল্পনা আরও সহজ হয়।
        </p>
        <p style="margin: 8px 0;">
          এভাবেই নিয়মিত লাভের গ্রাফ আরও উপরে উঠুক – আমরা সব সময় আপনার পাশে আছি। 🌾
        </p>
        <hr style="margin: 16px 0; border: none; border-top: 1px solid #e5e7eb;" />
        <p style="font-size: 12px; color: #6b7280; margin-top: 8px;">
          এই ইমেইলটি স্বয়ংক্রিয়ভাবে পাঠানো হয়েছে যখন আপনার দৈনিক নেট প্রফিট প্রথমবারের মতো ১ লক্ষ টাকার বেশি হয়েছে।
        </p>
      </div>
    `;

    const mailOptions = {
      from: `"Krishi Bondhu 2.0" <${process.env.GMAIL_USER}>`,
      to: email,
      subject,
      html,
    };

    await transporter.sendMail(mailOptions);

    return res.json({ success: true });
  } catch (err) {
    console.error("Email error:", err);
    return res.status(500).json({ error: "Failed to send email" });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});