BINA DATABASE: GitHub par saari files upload karein > Vercel > Add New > Project > Import > Deploy.
Text badalne ke liye public/ folder ki .html files edit karein. Admin panel: /admin.html#admin (database zaroori).

ADMIN PANEL + DATABASE (optional)
1. Firebase console > project banayein > Blaze plan par upgrade karein > SQL Connect > PostgreSQL instance banayein.
   Google Cloud console > APIs > "Cloud SQL Admin API" enable karein.
2. Google Cloud console > SQL > instance: database user aur password banayein; database ka naam aur "Connection name" note karein. Public IP on ho.
3. IAM > Service account banayein, role "Cloud SQL Client", JSON key download karein. Is key ko GitHub par KABHI upload na karein.
4. Us database user ko tables banane ki permission dein (database par SQL: GRANT ALL ON SCHEMA public TO "USER";).
5. github.com > New repository (Private) > "uploading an existing file" > zip ke andar ki saari files upload karein.
6. vercel.com > Add New > Project > repo import karein. Environment Variables:
   ADMIN_PASSWORD, SESSION_SECRET (lamba random text), INSTANCE_CONNECTION_NAME,
   DB_USER, DB_PASS, DB_NAME, GOOGLE_CREDENTIALS (JSON key ka poora text)
7. Deploy. Website kholein, /admin.html#admin kholein.
Business website ke liye Vercel Pro plan lein (Hobby sirf non-commercial hai).
