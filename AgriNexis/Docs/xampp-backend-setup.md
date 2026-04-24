# AgriNexis XAMPP PHP Backend Setup

## 1) Start services
- Open XAMPP Control Panel.
- Start **Apache** and **MySQL**.

## 2) Project location
Keep this project under:
- `C:/xampp/htdocs/AgriNexis/AgriNexis`

Then open in browser:
- `http://localhost/AgriNexis/AgriNexis/`

## 3) Database
No manual SQL import is required.
On first API request, backend auto-creates:
- Database: `agrinexis`
- Tables: `farmers`, `contact_messages`

## 4) Configure credentials (optional)
Edit:
- `api/config.php`

Default XAMPP values used:
- DB host: `127.0.0.1`
- DB user: `root`
- DB password: empty
- DB port: `3306`

## 5) API endpoints
- `api/register.php` (POST)
- `api/login.php` (POST)
- `api/farmers.php` (GET)
- `api/delete_farmer.php` (POST)
- `api/contact.php` (POST)
- `api/stats.php` (GET)

## 6) Admin login
Configured in `api/config.php`:
- ID: `admin`
- Password: `agrinexis123`

Change these in production.

## 7) Real-time homepage stats
Homepage "Impact So Far" cards now fetch live values from `api/stats.php` every 10 seconds.

The values are derived from backend counts:
- `Farms Connected` = count of rows in `farmers`
- `Water Saved (KL)` = (`farmers` × 7.5) + (`contact_messages` × 1.2)
- `Yield Increased (%)` = `8 + (farmers × 0.35)`, capped at `65`
