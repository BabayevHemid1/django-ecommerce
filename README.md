# NovaShop - Django E-Commerce Starter

This project includes:
- User authentication (register, login, logout)
- User dashboard
- Product catalog
- Cart and checkout
- Blog system
- Contact form
- Django admin models
- REST API + JWT
- PostgreSQL-ready config
- Docker + docker-compose
- Render / VPS deployment files

## 1. Setup locally
```bash
python -m venv venv
```

### Windows
```bash
venv\Scripts\activate
```

### macOS / Linux
```bash
source venv/bin/activate
```

Install requirements:
```bash
pip install -r requirements.txt
```

Create `.env` from example:
```bash
cp .env.example .env
```

Run migrations:
```bash
python manage.py makemigrations
python manage.py migrate
```

Create admin user:
```bash
python manage.py createsuperuser
```

(Optional) Load demo content:
```bash
python manage.py loaddata fixtures/demo_data.json
```

Start server:
```bash
python manage.py runserver
```

Open:
- Home: http://127.0.0.1:8000/
- Admin: http://127.0.0.1:8000/admin/
- API products: http://127.0.0.1:8000/api/products/

## 2. PostgreSQL
Example `.env` database value:
```env
DATABASE_URL=postgres://novashop:novashop@127.0.0.1:5432/novashop
```

## 3. JWT API
Get token:
```bash
curl -X POST http://127.0.0.1:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"username":"youruser","password":"yourpass"}'
```

Use token:
```bash
curl http://127.0.0.1:8000/api/my-orders/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## 4. Docker
Build and run:
```bash
docker compose up --build
```

## 5. Render deployment
- Push project to GitHub
- Create new Render Web Service
- Render will read `render.yaml`
- Set production email values in environment if needed

## 6. Suggested next upgrades
- Stripe / PayPal payment integration
- Order filtering in dashboard
- Product search
- Wishlist / reviews
- Celery background jobs
