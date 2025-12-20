# Library Work Automate

Complete library management system with real-time attendance tracking using QR codes and GPS verification.

## Features

✅ **Student Management** - Add, edit, remove students with complete records
✅ **Seat Allocation (WOW)** - Manage seat bookings with shift-based allocation
✅ **Seat Graph** - Visual seat booking dashboard with 4 shifts
✅ **Payment Tracking** - Track monthly payments with partial/full payment support
✅ **QR Code Attendance** - Real camera-based QR scanning for attendance
✅ **GPS Verification** - Location-based access control (20m range)
✅ **Multiple IN/OUT** - Students can mark multiple entries per day
✅ **Attendance History** - Calendar view with monthly summaries
✅ **Real-time Sync** - All data stored in Supabase

## Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Hono (Cloudflare Workers)
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Cloudflare Pages
- **QR Scanner**: html5-qrcode library
- **Storage**: Real-time with Supabase

## URLs

- **Local Development**: http://localhost:3000
- **Production**: (will be set after deployment)

## Supabase Configuration

Project ID: `ytsdcglnbxpybdfnucjn`
Project URL: `https://ytsdcglnbxpybdfnucjn.supabase.co`

## Setup Instructions

### 1. Supabase SQL Schema

Go to Supabase SQL Editor and paste:

```sql
-- Students Table
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    full_name TEXT NOT NULL,
    father_name TEXT NOT NULL,
    address TEXT NOT NULL,
    mobile_number TEXT UNIQUE NOT NULL,
    admission_date DATE NOT NULL,
    username TEXT NOT NULL,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    seat INTEGER NOT NULL,
    shift INTEGER NOT NULL CHECK (shift BETWEEN 1 AND 4),
    mobile_number TEXT NOT NULL REFERENCES students(mobile_number) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(seat, shift)
);

-- Payment Records Table
CREATE TABLE IF NOT EXISTS payment_records (
    id SERIAL PRIMARY KEY,
    mobile_number TEXT NOT NULL REFERENCES students(mobile_number) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    required_amount INTEGER NOT NULL,
    paid_amount INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(mobile_number, year, month)
);

-- Payment Overrides Table
CREATE TABLE IF NOT EXISTS payment_overrides (
    id SERIAL PRIMARY KEY,
    mobile_number TEXT UNIQUE NOT NULL REFERENCES students(mobile_number) ON DELETE CASCADE,
    custom_rate INTEGER DEFAULT 0,
    fixed_total_payment INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Library Settings Table
CREATE TABLE IF NOT EXISTS library_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    qr_code TEXT NOT NULL,
    location_lat DECIMAL(10, 8) NOT NULL,
    location_lng DECIMAL(11, 8) NOT NULL,
    location_range INTEGER DEFAULT 20,
    location_set BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Attendance Records Table
CREATE TABLE IF NOT EXISTS attendance_records (
    id SERIAL PRIMARY KEY,
    mobile_number TEXT NOT NULL REFERENCES students(mobile_number) ON DELETE CASCADE,
    date DATE NOT NULL,
    times TEXT NOT NULL,
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(mobile_number, date)
);

-- Insert default settings
INSERT INTO library_settings (id, qr_code, location_lat, location_lng, location_range, location_set)
VALUES (1, 'LibraryWorkAutomate_StaticQR_v1', 25.6127, 85.1589, 20, false)
ON CONFLICT (id) DO NOTHING;
```

### 2. Local Development

```bash
# Install dependencies
npm install

# Build project
npm run build

# Start development server
pm2 start ecosystem.config.cjs

# Check logs
pm2 logs --nostream

# Test
curl http://localhost:3000
```

### 3. Production Deployment

```bash
# Build and deploy to Cloudflare Pages
npm run deploy:prod
```

## Admin Credentials

- Mobile: `6201530654`
- Password: `Avinash`

## Student Login

Students login with:
- Username: Their mobile number
- Password: First 4 letters of name + last 4 digits of mobile

## Features Documentation

### QR & Location Setup

1. Go to Dashboard → QR & LOCATION
2. Click "Set GPS Location" (requires admin password)
3. Allow location access - current location will be saved
4. Click "Generate/Print QR Code" to generate QR for students

### Attendance Marking

Students must:
1. Enable location and camera permissions
2. Be within 20m of library location
3. Scan the library QR code
4. First scan = IN, Second scan = OUT
5. Can mark multiple IN/OUT entries per day

### Payment Management

1. **Pay Details**: View last 3 months payment status
2. **Make Payment → P Details**: Mark payments for entire year
3. Double-click on any month cell to mark payment
4. Supports full payment or partial payment
5. Admin password required for all payment operations

### WOW (Seat Allocation)

1. Enter seat number in "Seat No" column (e.g., `5` for full day, `5.2` for shift 2 only)
2. Batch time automatically calculated based on shifts
3. Double-click payment cell to set custom rates or fixed amounts
4. All changes sync to Graph view automatically

## Data Flow

1. All data stored in Supabase (PostgreSQL)
2. Real-time sync on every operation
3. No data stored in browser localStorage
4. Camera and GPS accessed directly from device

## Last Updated

December 2025
