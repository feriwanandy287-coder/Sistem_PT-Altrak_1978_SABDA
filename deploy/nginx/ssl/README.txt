Letakkan file SSL certificate di folder ini:

- fullchain.pem  → sertifikat SSL Anda (dari Let's Encrypt atau provider lain)
- privkey.pem    → private key SSL Anda

JANGAN commit file .pem ke Git (sudah diexclude di .gitignore).

-----------------------------------------------------------------
Cara mendapatkan SSL gratis dengan Let's Encrypt:
-----------------------------------------------------------------

Jika menggunakan server Linux langsung (tanpa Docker):
  sudo apt install certbot python3-certbot-nginx
  sudo certbot --nginx -d yourdomain.com

Jika menggunakan Docker Compose:
  Ganti path ssl_certificate di nginx.conf dengan path Let's Encrypt:
    /etc/letsencrypt/live/yourdomain.com/fullchain.pem
    /etc/letsencrypt/live/yourdomain.com/privkey.pem
  Dan mount volume di docker-compose.yml:
    - /etc/letsencrypt:/etc/letsencrypt:ro

-----------------------------------------------------------------
Untuk testing lokal (self-signed certificate):
-----------------------------------------------------------------
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout nginx/ssl/privkey.pem \
    -out nginx/ssl/fullchain.pem \
    -subj "/C=ID/ST=Jakarta/L=Jakarta/O=SABDA/CN=localhost"
