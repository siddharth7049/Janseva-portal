JANSEVA COMPLETE PROJECT (FRONTEND + REAL EMAIL OTP BACKEND)
=============================================================

HOW TO RUN THIS COMPLETE FOLDER ON YOUR LAPTOP:

1. Extract this entire ZIP file to your Desktop (one single complete folder).
2. Open "server/.env" and fill in:
   - MONGODB_URI (your MongoDB connection string)
   - SMTP_EMAIL (your Gmail address)
   - SMTP_APP_PASSWORD (your 16-character Google App Password)
   (Also check ".env" in the main folder and add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.)

3. Open this folder in VS Code and open two terminals:
   - Terminal 1 (Email OTP Server):
     cd server
     npm install
     npm start

   - Terminal 2 (JanSeva Website):
     npm install
     npm run dev

4. Open http://localhost:5173 in your browser!
