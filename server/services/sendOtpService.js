import { Resend } from "resend";
import OTP from "../models/otpModel.js";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendOtpService(email) {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  
  await OTP.deleteMany({ email });
  await OTP.create({ email, otp });

  await resend.emails.send({
    from: "Storage App <otp@prerak.dev>",
    to: email,
    subject: "Your OTP Code",
    html: `<p>Your OTP code is: <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
  });
}
