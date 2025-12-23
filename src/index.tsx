import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import { createClient } from '@supabase/supabase-js'
import QRCode from 'qrcode'
import { readFileSync } from 'fs'
import { join } from 'path'

// Read index.html at build time
const indexHTML = readFileSync(join(process.cwd(), 'public', 'index.html'), 'utf-8')

type Bindings = {
  SUPABASE_URL: string
  SUPABASE_ANON_KEY: string
  OWNER_MOBILE: string
  OWNER_PASSWORD: string
}

const app = new Hono<{ Bindings: Bindings }>()

// Enable CORS
app.use('/api/*', cors())

// Serve static files
app.use('/static/*', serveStatic({ root: './public' }))

// Helper function to create Supabase client
function getSupabaseClient(env: Bindings) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)
}

// API Routes

// Get all students
app.get('/api/students', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .order('id', { ascending: true })
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data)
})

// Add new student
app.post('/api/students', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const body = await c.req.json()
  
  // Generate username and password
  const username = body.mobileNumber
  const password = body.fullName.substring(0, 4) + body.mobileNumber.substring(6)
  
  const { data, error } = await supabase
    .from('students')
    .insert([{
      full_name: body.fullName,
      father_name: body.fatherName,
      address: body.address,
      mobile_number: body.mobileNumber,
      admission_date: body.admissionDate,
      username: username,
      password: password
    }])
    .select()
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data[0])
})

// Update student (replace)
app.put('/api/students/:mobile', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const mobile = c.req.param('mobile')
  const body = await c.req.json()
  
  const username = body.mobileNumber
  const password = body.fullName.substring(0, 4) + body.mobileNumber.substring(6)
  
  const { data, error } = await supabase
    .from('students')
    .update({
      full_name: body.fullName,
      father_name: body.fatherName,
      address: body.address,
      mobile_number: body.mobileNumber,
      admission_date: body.admissionDate,
      username: username,
      password: password
    })
    .eq('mobile_number', mobile)
    .select()
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data[0])
})

// Delete student (mark as removed)
app.delete('/api/students/:mobile', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const mobile = c.req.param('mobile')
  
  const { data, error } = await supabase
    .from('students')
    .update({
      full_name: '--- REMOVED ---',
      father_name: '--- REMOVED ---',
      address: '--- REMOVED ---'
    })
    .eq('mobile_number', mobile)
    .select()
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data[0])
})

// Get bookings (seat allocations)
app.get('/api/bookings', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data)
})

// Add or update booking
app.post('/api/bookings', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const body = await c.req.json()
  
  const { data, error } = await supabase
    .from('bookings')
    .upsert([{
      seat: body.seat,
      shift: body.shift,
      mobile_number: body.mobile,
      name: body.name,
      address: body.address
    }], {
      onConflict: 'seat,shift'
    })
    .select()
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data[0])
})

// Delete booking
app.delete('/api/bookings/:seat/:shift', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const seat = parseInt(c.req.param('seat'))
  const shift = parseInt(c.req.param('shift'))
  
  const { data, error } = await supabase
    .from('bookings')
    .delete()
    .eq('seat', seat)
    .eq('shift', shift)
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json({ success: true })
})

// Get payment records
app.get('/api/payments', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const { data, error } = await supabase
    .from('payment_records')
    .select('*')
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data)
})

// Add payment
app.post('/api/payments', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const body = await c.req.json()
  
  const { data, error } = await supabase
    .from('payment_records')
    .upsert([{
      mobile_number: body.mobile,
      year: body.year,
      month: body.month,
      required_amount: body.requiredAmount,
      paid_amount: body.paidAmount
    }], {
      onConflict: 'mobile_number,year,month'
    })
    .select()
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data[0])
})

// Get payment overrides
app.get('/api/payment-overrides', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const { data, error } = await supabase
    .from('payment_overrides')
    .select('*')
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data)
})

// Set payment override
app.post('/api/payment-overrides', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const body = await c.req.json()
  
  const { data, error } = await supabase
    .from('payment_overrides')
    .upsert([{
      mobile_number: body.mobile,
      custom_rate: body.customRate || 0,
      fixed_total_payment: body.fixedTotalPayment || 0
    }], {
      onConflict: 'mobile_number'
    })
    .select()
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data[0])
})

// Get library settings (QR & Location)
app.get('/api/settings', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const { data, error } = await supabase
    .from('library_settings')
    .select('*')
    .eq('id', 1)
    .single()
  
  if (error && error.code !== 'PGRST116') {
    return c.json({ error: error.message }, 500)
  }
  
  if (!data) {
    // Create default settings
    const { data: newData, error: insertError } = await supabase
      .from('library_settings')
      .insert([{
        id: 1,
        qr_code: 'LibraryWorkAutomate_StaticQR_v1',
        location_lat: 25.6127,
        location_lng: 85.1589,
        location_range: 20,
        location_set: false
      }])
      .select()
      .single()
    
    if (insertError) {
      return c.json({ error: insertError.message }, 500)
    }
    
    return c.json(newData)
  }
  
  return c.json(data)
})

// Update library settings
app.put('/api/settings', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const body = await c.req.json()
  
  const { data, error } = await supabase
    .from('library_settings')
    .update({
      location_lat: body.lat,
      location_lng: body.lng,
      location_range: body.range || 20,
      location_set: true
    })
    .eq('id', 1)
    .select()
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data[0])
})

// Generate QR Code
app.get('/api/qrcode', async (c) => {
  try {
    const qrData = 'LibraryWorkAutomate_StaticQR_v1'
    const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
    
    return c.json({ qrCode: qrCodeDataUrl })
  } catch (error) {
    return c.json({ error: 'Failed to generate QR code' }, 500)
  }
})

// Get attendance records
app.get('/api/attendance', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .order('date', { ascending: false })
  
  if (error) {
    return c.json({ error: error.message }, 500)
  }
  
  return c.json(data)
})

// Mark attendance
app.post('/api/attendance', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const body = await c.req.json()
  
  // Check existing attendance for today
  const { data: existing, error: fetchError } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('mobile_number', body.mobile)
    .eq('date', body.date)
    .single()
  
  let times = []
  
  if (existing) {
    // Parse existing times
    times = JSON.parse(existing.times)
    
    // Check if the last entry has an 'out' time
    const lastEntry = times[times.length - 1]
    
    if (!lastEntry.out) {
      // Mark OUT
      lastEntry.out = body.time
    } else {
      // Add new IN entry
      times.push({ in: body.time })
    }
    
    // Update existing record
    const { data, error } = await supabase
      .from('attendance_records')
      .update({
        times: JSON.stringify(times),
        location_lat: body.lat,
        location_lng: body.lng
      })
      .eq('mobile_number', body.mobile)
      .eq('date', body.date)
      .select()
    
    if (error) {
      return c.json({ error: error.message }, 500)
    }
    
    return c.json(data[0])
  } else {
    // Create new attendance record with IN
    times = [{ in: body.time }]
    
    const { data, error } = await supabase
      .from('attendance_records')
      .insert([{
        mobile_number: body.mobile,
        date: body.date,
        times: JSON.stringify(times),
        location_lat: body.lat,
        location_lng: body.lng
      }])
      .select()
    
    if (error) {
      return c.json({ error: error.message }, 500)
    }
    
    return c.json(data[0])
  }
})

// Login endpoint
app.post('/api/login', async (c) => {
  const supabase = getSupabaseClient(c.env)
  const body = await c.req.json()
  
  if (body.type === 'owner') {
    if (body.mobile === c.env.OWNER_MOBILE && body.password === c.env.OWNER_PASSWORD) {
      return c.json({ success: true, type: 'owner' })
    }
    return c.json({ success: false, message: 'Invalid credentials' }, 401)
  } else {
    // Student login
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('username', body.mobile)
      .eq('password', body.password)
      .single()
    
    if (error || !data) {
      return c.json({ success: false, message: 'Invalid credentials' }, 401)
    }
    
    return c.json({ success: true, type: 'student', student: data })
  }
})

// Default route - serve index.html
app.get('/', (c) => {
  return c.html(indexHTML)
})

export default app

const mainHTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Library Work Automate - Dashboard</title>
    <style>
        /* CSS से आपका original file */
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;900&display=swap');

        :root {
            --bg-color: #0b0c10;
            --gradient-start: #663399;
            --gradient-end: #00bcd4;
            --glow-color: #ff2a6d;
            --text-color: #ffffff;
            --input-bg: rgba(255, 255, 255, 0.05);
            --secondary-bg: rgba(17, 18, 23, 0.9);
            --attendance-summary-bg: #1e1e2d;
            --detail-panel-bg: rgba(17, 18, 23, 0.95);
            --login-bg: #1a1a2e;
            --login-border: #4CAF50;
            --login-glow: #00bcd4;
            --modal-bg: #1e1e2d;
            --modal-border: var(--glow-color);
            --modal-button-height: 45px;
        }

        body {
            font-family: 'Montserrat', sans-serif;
            margin: 0; padding: 0; min-height: 100vh;
            display: flex; justify-content: center; align-items: center;
            background: var(--bg-color); overflow-x: hidden; position: relative;
            touch-action: manipulation;
        }
        
        body::before {
            content: ''; position: absolute; top: 0; left: 0; width: 300%; height: 300%;
            background: linear-gradient(45deg, var(--gradient-start) 0%, #3366ff 25%, var(--gradient-end) 50%, var(--glow-color) 75%, var(--gradient-start) 100%);
            background-size: 200% 200%; opacity: 0.15; animation: gradientMove 30s infinite linear;
        }
        @keyframes gradientMove { 0% { background-position: 0% 50%; } 100% { background-position: 100% 50%; } }
        @keyframes subtleTilt { 0%, 100% { transform: perspective(1000px) rotateY(0deg) scale(1); } 50% { transform: perspective(1000px) rotateY(1deg) scale(1.01); } }
        
        .login-container, .main-panel {
            position: relative; z-index: 10; padding: 40px 30px; border-radius: 20px;
            background: var(--secondary-bg); box-shadow: 0 0 40px rgba(0, 0, 0, 0.5);
            border: 2px solid var(--gradient-end); color: var(--text-color);
            width: 95%; max-width: 800px;
            box-sizing: border-box;
        }
        
        .login-container {
            max-width: 420px;
            animation: subtleTilt 10s infinite ease-in-out;
            background: var(--login-bg);
            border: 3px solid var(--login-border);
            box-shadow: 0 0 50px rgba(76, 175, 80, 0.5), 0 0 20px var(--login-glow);
        }
        
        .header-text h1 {
            background: linear-gradient(45deg, var(--login-border), var(--login-glow)) !important;
            -webkit-background-clip: text !important;
            -webkit-text-fill-color: transparent !important;
            text-shadow: 0 0 10px rgba(0, 188, 212, 0.5) !important;
        }

        .input-group input:focus {
            outline: none;
            border-color: var(--login-glow) !important;
            box-shadow: 0 0 10px var(--login-glow) !important;
        }

        .login-btn-final {
            background: linear-gradient(45deg, var(--login-border), var(--login-glow)) !important;
            box-shadow: 0 5px 20px rgba(0, 188, 212, 0.4) !important;
        }

        .tab-button.active {
            background: linear-gradient(45deg, var(--login-border), var(--login-glow)) !important;
            box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4) !important;
        }

        #dashboardPanel, #studentViewPanel, #seatGraphPanel, #wowViewPanel, #payDetailsPanel, #attendanceViewPanel, #payActionPanel, #pDetailsPanel,
        #settingsPanel, #studentDashboardPanel, #studentPaymentPanel {
            display: none;
            padding: 0;
            box-shadow: none; border: none;
        }

        .main-panel-content { padding: 0; }

        .welcome-header { text-align: center; margin-bottom: 40px; }
        .welcome-header h2 { margin: 0; font-size: 2.5rem; color: #dc3545; letter-spacing: 5px; font-weight: 900; }
        .welcome-header h1 { margin: 0; height: 0; font-size: 0; opacity: 0; }
        .welcome-header p { color: #bbb; margin: 10px 0 0 0; font-size: 1rem; }

        .student-welcome-card {
            background: linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02));
            border: 1px solid rgba(255,255,255,0.1);
            border-left: 4px solid var(--glow-color);
            border-radius: 15px;
            padding: 20px;
            text-align: center;
            margin-bottom: 30px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            backdrop-filter: blur(10px);
            position: relative;
            overflow: hidden;
        }

        .student-welcome-card::after {
            content: ''; position: absolute; top: 0; right: 0; width: 100px; height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.03));
            transform: skewX(-20deg); pointer-events: none;
        }

        .welcome-sub-text {
            color: #aaa; font-size: 0.9rem; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 5px;
        }

        .student-name-hero {
            font-size: 2rem;
            font-weight: 900;
            background: linear-gradient(to right, #ffffff, #e0e0e0);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 15px;
            text-shadow: 0 2px 10px rgba(0,0,0,0.5);
        }

        .seat-badge {
            display: inline-flex; align-items: center; gap: 8px;
            background: rgba(0, 188, 212, 0.15);
            color: #00bcd4;
            padding: 8px 16px;
            border-radius: 50px;
            font-size: 0.9rem;
            font-weight: 700;
            border: 1px solid rgba(0, 188, 212, 0.3);
            box-shadow: 0 0 15px rgba(0, 188, 212, 0.1);
        }
        .seat-badge i { font-size: 1rem; }

        .button-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; }

        .dashboard-btn {
            padding: 30px 15px; border: none; border-radius: 15px; font-size: 1.1rem; font-weight: 700;
            text-align: center; cursor: pointer; transition: all 0.3s ease-in-out; color: var(--text-color);
            background: linear-gradient(135deg, var(--gradient-start), #3366ff);
            box-shadow: 0 5px 20px rgba(0, 0, 0, 0.5); position: relative; overflow: hidden;
            display: flex; flex-direction: column; justify-content: center; align-items: center;
        }
        .dashboard-btn i { margin-bottom: 10px; font-size: 1.5rem; }

        .dashboard-btn:hover { transform: translateY(-5px) scale(1.03); box-shadow: 0 10px 30px var(--glow-color); background: linear-gradient(135deg, var(--glow-color), var(--gradient-end)); }

        .logout-btn {
            width: 100%; padding: 12px; margin-top: 30px; font-weight: 700; cursor: pointer; border-radius: 10px; transition: all 0.3s ease;
            background: none; border: 2px solid var(--glow-color); color: var(--glow-color);
        }
        .logout-btn:hover { background: var(--glow-color); color: var(--bg-color); }

        .action-buttons-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 20px;
        }

        .action-buttons-footer .panel-title {
            font-size: 1.2rem;
            font-weight: 700;
            color: var(--gradient-end);
        }

        .back-btn, .print-btn, #toggleFormBtn {
            padding: 10px 20px;
            font-weight: 700;
            cursor: pointer;
            border-radius: 10px;
            transition: all 0.3s ease;
            width: auto;
            margin: 0;
            font-size: 1rem;
        }

        .back-btn { background: none; border: 2px solid var(--gradient-end); color: var(--gradient-end); }
        .back-btn:hover { background: var(--gradient-end); color: var(--bg-color); }
        .print-btn { background: #1976D2; color: var(--text-color); border: none; }
        .print-btn:hover { background: #1565C0; }
        #toggleFormBtn:hover { opacity: 0.9; }

        .student-header-controls { display: flex; justify-content: flex-end; align-items: center; margin-bottom: 0; padding-top: 10px; padding-bottom: 0; }

        #studentForm {
            display: none;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px; margin-top: 20px; margin-bottom: 30px; padding: 20px;
            border: 1px solid var(--gradient-start); border-radius: 10px;
        }

        #studentForm input {
            padding: 10px; border-radius: 8px; border: 1px solid var(--gradient-end);
            background: var(--input-bg); color: var(--text-color); font-size: 1rem; box-sizing: border-box;
        }

        .submit-data-btn:hover { opacity: 0.9; }

        .data-table-container { overflow-x: auto; max-height: 50vh; }

        #studentTable, #wowTable, #payDetailsTable, #attendanceTable, #detailedAttendanceTable, #pDetailsTableFullYear {
            width: 100%; border-collapse: collapse; min-width: 1000px;
        }

        #studentTable th, #studentTable td, #wowTable th, #wowTable td, #payDetailsTable th, #payDetailsTable td, #attendanceTable th, #attendanceTable td, #detailedAttendanceTable th, #detailedAttendanceTable td, #pDetailsTableFullYear th, #pDetailsTableFullYear td {
            padding: 12px 15px; text-align: left; border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        #studentTable th, #wowTable th, #payDetailsTable th, #attendanceTable th, #detailedAttendanceTable th, #pDetailsTableFullYear th {
            color: #000; font-weight: 700; position: sticky; top: 0; box-shadow: 0 2px 5px rgba(0, 0, 0, 0.5);
            border-bottom: 3px solid; white-space: nowrap; background-color: #fff;
        }

        #studentTable th:nth-child(1), #wowTable th:nth-child(1), #payDetailsTable th:nth-child(2), #attendanceTable th:nth-child(2), #pDetailsTableFullYear th:nth-child(2) { border-color: var(--gradient-start); }
        #studentTable th:nth-child(2), #wowTable th:nth-child(2), #payDetailsTable th:nth-child(3), #attendanceTable th:nth-child(3), #pDetailsTableFullYear th:nth-child(3) { border-color: var(--glow-color); }
        #studentTable th:nth-child(3), #wowTable th:nth-child(3), #payDetailsTable th:nth-child(4) { border-color: #17a2b8; }
        #studentTable th:nth-child(4), #wowTable th:nth-child(4), #payDetailsTable th:nth-child(5) { border-color: #ffc107; }
        #studentTable th:nth-child(5), #wowTable th:nth-child(5), #payDetailsTable th:nth-child(6) { border-color: var(--gradient-end); }
        #studentTable th:nth-child(6), #wowTable th:nth-child(6) { border-color: #3366ff; }
        #studentTable th:nth-child(7), #wowTable th:nth-child(7) { border-color: #4caf50; }
        #studentTable th:nth-child(8), #wowTable th:nth-child(8) { border-color: #f44336; }

        #studentTable tbody td, #wowTable tbody td, #payDetailsTable tbody td, #attendanceTable tbody td, #detailedAttendanceTable tbody td, #pDetailsTableFullYear tbody td {
            color: #000; background-color: #FFFFFF;
        }

        #studentTable tbody tr:nth-child(odd), #wowTable tbody tr:nth-child(odd), #payDetailsTable tbody tr:nth-child(odd), #attendanceTable tbody tr:nth-child(odd), #detailedAttendanceTable tbody tr:nth-child(odd), #pDetailsTableFullYear tbody tr:nth-child(odd) {
            background-color: #f0f0f0;
        }

        #studentTable tbody tr { cursor: pointer; }
        #studentTable tbody tr:hover { background-color: #e6f7ff; }

        #wowTable th:nth-child(6) { border-color: #FF5722; }
        #wowTable th:nth-child(7) { border-color: #009688; }
        #wowTable th:nth-child(8) { border-color: #FFC107; }

        #wowTable tbody td:nth-child(8) { cursor: pointer; font-weight: bold; }
        #wowTable tbody tr:hover td:nth-child(8) { background-color: #fff1c8; }

        .wow-input-seat {
            background: #f8f8f8; border: 1px solid #ccc; color: #000; padding: 5px; width: 90%;
            border-radius: 5px; text-align: center; box-sizing: border-box;
        }

        .wow-batch-input {
            background: #f8f8f8; border: 1px solid #ccc; color: #000; text-align: center; width: 100%;
            display: block; margin-bottom: 5px; padding: 5px; border-radius: 5px; height: auto;
            white-space: normal; box-sizing: border-box;
        }

        .controls {
            margin-bottom: 20px; padding: 15px; background-color: var(--secondary-bg);
            border: 1px solid var(--gradient-start); border-radius: 8px; display: none;
            align-items: center; gap: 15px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05); color: var(--text-color);
        }

        .controls.show { display: flex; }
        .controls label { font-weight: bold; color: var(--text-color); }

        .controls input[type="number"] {
            padding: 8px; border: 1px solid var(--gradient-end); border-radius: 4px; width: 80px;
            text-align: center; font-size: 16px; background: var(--input-bg); color: var(--text-color); box-sizing: border-box;
        }

        .controls button {
            padding: 8px 15px; background-color: var(--gradient-start); color: white; border: none;
            border-radius: 4px; cursor: pointer; font-size: 16px; transition: background-color 0.2s;
        }
        .controls button:hover { background-color: #582a86; }

        .booking-table {
            width: 100%; border-collapse: collapse; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
            background-color: var(--secondary-bg); color: var(--text-color);
        }

        .booking-table th, .booking-table td {
            border: 1px solid rgba(255, 255, 255, 0.1); padding: 0; text-align: center; height: 50px;
        }

        .booking-table th {
            background-color: var(--gradient-end); color: var(--bg-color); font-weight: bold; padding: 12px 8px;
            position: sticky; top: 0; z-index: 10;
        }

        .seat-number-cell {
            padding: 12px 8px; background-color: rgba(255, 255, 255, 0.05); font-weight: bold; cursor: pointer;
        }

        .shift-box {
            cursor: pointer; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
            font-weight: bold; transition: background-color 0.2s, transform 0.1s; user-select: none;
            padding: 8px; box-sizing: border-box; color: var(--bg-color); font-size: 0.8rem; line-height: 1;
        }

        .available { background-color: #d4edda; color: #155724; }
        .available:hover { background-color: #c3e6cb; transform: scale(1.02); }
        .booked { background-color: #f8d7da; color: #721c24; font-weight: 500; }

        #payDetailsTable th:nth-child(1), #pDetailsTableFullYear th:nth-child(1) { border-color: #f44336; }
        #payDetailsTable .month-sub-header, #attendanceTable .date-sub-header, #detailedAttendanceTable .date-sub-header, #pDetailsTableFullYear .month-sub-header {
            font-size: 0.9em; padding: 8px 5px; border-bottom: 1px solid #ccc;
        }

        #payDetailsTable .payment-cell, #pDetailsTableFullYear .payment-cell {
            text-align: center; font-weight: bold; font-size: 1.2em; color: #4caf50;
        }

        #payDetailsTable .address-cell, #pDetailsTableFullYear .address-cell { line-height: 1.4; }
        .admission-status { font-weight: bold; }
        .admission-future { color: #28a745; }
        .admission-due { color: #fd7e14; }
        .admission-late { color: #dc3545; }

        #detailedAttendancePanel {
            display: none; padding: 0; background: var(--detail-panel-bg); max-width: 900px; margin: 0 auto;
        }

        #attendanceSummaryPanel {
            text-align: center; padding: 15px 20px; margin-bottom: 20px; background: var(--attendance-summary-bg);
            border: 2px solid var(--glow-color); border-radius: 10px;
        }

        .summary-header {
            font-size: 1.5rem; font-weight: 900; color: var(--gradient-end); margin-bottom: 10px;
        }

        .summary-details {
            display: flex; justify-content: space-around; align-items: center; padding: 10px 0;
            border-top: 1px solid rgba(255, 255, 255, 0.2);
        }

        .summary-count-box { font-size: 1.1rem; font-weight: 700; }

        #attendanceTable .attendance-absent, #detailedAttendanceTable .attendance-absent {
            color: #dc3545; font-weight: 900; text-align: center; font-size: 1.2rem; padding: 5px;
        }
        #attendanceTable { min-width: 1000px; }

        #calendarGridContainer {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 5px;
            padding: 10px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 8px;
            background: white;
        }

        .day-label {
            text-align: center; font-weight: 700; color: var(--gradient-end); padding: 5px; font-size: 0.9rem;
        }

        .date-box {
            aspect-ratio: 1 / 1.5; border-radius: 5px; display: flex; flex-direction: column; padding: 3px;
            font-size: 0.8rem; text-align: center; overflow: hidden; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
            transition: transform 0.1s; border: 1px solid #ddd;
            min-width: 0;
        }

        .date-box-header { font-weight: 900; color: #000; padding-bottom: 2px; font-size: 1.2em; }
        .date-box-body { font-size: 0.7rem; line-height: 1.2; overflow: hidden; color: #000; }
        .date-box.present { background-color: #d4edda; color: #155724; }
        .date-box.absent { background-color: #f8d7da; color: #721c24; }
        .date-box.future, .date-box.padding { background-color: #e0e0e0; color: #666; }
        .date-box.padding .date-box-header, .date-box.future .date-box-header { color: #666; }

        #attendanceTable tbody td:nth-child(2) { cursor: pointer; transition: background-color 0.2s; }
        #attendanceTable tbody td:nth-child(2):hover { background-color: #f0f0f0; }

        #payActionPanel .action-button-grid {
            display: flex; justify-content: center; gap: 30px; margin-top: 40px;
        }

        #payActionPanel .action-button-grid .dashboard-btn {
            width: 250px; padding: 30px 15px; background: linear-gradient(135deg, #FF9800, #FFC107); font-size: 1.1rem;
        }

        #payActionPanel .action-button-grid .dashboard-btn:hover {
             box-shadow: 0 10px 30px var(--glow-color); background: linear-gradient(135deg, var(--glow-color), var(--gradient-end));
        }

        #payActionPanel .welcome-header h2 { color: #dc3545 !important; }

        #dueMonthsContainer {
            padding: 20px; background: rgba(0,0,0,0.2); border-radius: 10px; max-height: 40vh;
            overflow-y: auto; margin-bottom: 20px;
        }

        #dueMonthsContainer div { padding: 10px; font-size: 1.1rem; border-bottom: 1px solid rgba(255,255,255,0.1); }
        #dueMonthsContainer div:last-child { border-bottom: none; }
        #dueMonthsContainer label { margin-left: 15px; }

        #proceedToPayBtn {
            width: 100%; padding: 15px; font-size: 1.2rem; font-weight: 700; background: var(--gradient-start);
            border: none; border-radius: 10px; cursor: pointer; margin-bottom: 20px;
        }

        .modal-overlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.8); display: none; justify-content: center;
            align-items: center; z-index: 1000;
        }

        .modal-content {
            background: var(--modal-bg); padding: 30px; border-radius: 15px;
            max-width: 450px; width: 90%; box-shadow: 0 0 30px var(--modal-border);
            border: 2px solid var(--modal-border); color: var(--text-color);
        }

        .modal-header {
            font-size: 1.5rem; font-weight: 900; color: var(--gradient-end); margin-bottom: 20px;
            text-align: center;
        }

        .modal-info p { margin: 10px 0; font-size: 1.1rem; }
        .modal-options { margin-top: 20px; }

        .modal-options label {
            display: block; margin: 15px 0; cursor: pointer; font-size: 1rem; font-weight: 700;
        }

        .modal-options input[type="radio"], .modal-options input[type="checkbox"] {
            margin-right: 10px; transform: scale(1.2);
        }

        .modal-input {
            width: 100%; padding: 10px; margin-top: 10px; border-radius: 8px;
            border: 1px solid var(--gradient-end); background: var(--input-bg);
            color: var(--text-color); box-sizing: border-box;
        }

        #partialPaymentAmount, #adminPaymentPassword {
             width: 90%;
        }

        .modal-submit-btn, .modal-action-btn {
            width: 100%;
            padding: 10px 12px;
            margin-top: 15px;
            font-weight: 700;
            border: none;
            border-radius: 10px;
            cursor: pointer;
            transition: opacity 0.3s, transform 0.2s;
            height: var(--modal-button-height);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1rem;
        }

        .modal-submit-btn {
            background: linear-gradient(45deg, var(--login-border), var(--login-glow));
            color: var(--bg-color);
        }

        .modal-submit-btn:hover, .modal-action-btn:hover { opacity: 0.9; transform: scale(1.01); }

        #actionOptions {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        #actionOptions .dashboard-btn {
            width: 100%;
            padding: 10px 15px;
            font-size: 1rem;
            min-height: var(--modal-button-height);
            display: flex;
            justify-content: center;
            align-items: center;
            margin-top: 0;
        }

        #removeStudentBtn {
             background: linear-gradient(135deg, #dc3545, #f44336) !important;
             box-shadow: 0 5px 15px rgba(220, 53, 69, 0.4);
        }

        #replaceNameBtn {
             background: linear-gradient(135deg, #28a745, #4caf50) !important;
             box-shadow: 0 5px 15px rgba(40, 167, 69, 0.4);
        }

        #closeStudentActionModal {
             width: 100%;
             padding: 10px;
             background: none;
             border: 2px solid var(--gradient-end);
             color: var(--gradient-end);
        }

        @media print {
            body {
                background: white !important; display: block; min-height: auto; position: static; height: auto !important; overflow: visible !important;
                margin: 0; padding: 0; width: 100% !important; max-width: none !important;
            }
            body::before { display: none !important; }
            .login-container, #dashboardPanel, #payActionPanel, #settingsPanel, #studentDashboardPanel, #studentPaymentPanel, .modal-overlay {
                display: none !important;
            }
            .action-buttons-footer, .student-header-controls, .controls, #toggleFormBtn, .back-btn, .print-btn { display: none !important; }

            .main-panel {
                display: block !important; position: static; margin: 0 !important;
                padding: 0.5cm !important; box-shadow: none !important; border: none !important;
                width: 100% !important; max-width: none !important; background: white !important;
                color: black !important;
            }

            #studentViewPanel h3, #seatGraphPanel h3, #wowViewPanel h3, #payDetailsPanel h3, #attendanceViewPanel h3, #payActionPanel h3, #pDetailsPanel h3 {
                display: block !important; color: black !important; font-size: 1.1rem;
                margin: 0 0 8px 0 !important; padding: 0 !important; text-align: left;
            }

            .data-table-container { overflow: visible !important; max-height: none !important; }

            #studentTable, #wowTable, .booking-table, #payDetailsTable, #attendanceTable, #pDetailsTableFullYear {
                width: 100%; border-collapse: collapse; font-size: 8.5pt; color: #000; min-width: 100%; table-layout: fixed;
            }

            #studentTable th, #wowTable th, #payDetailsTable th, #attendanceTable th, #pDetailsTableFullYear th {
                color: white !important; font-weight: 700; border: 1px solid #000 !important; padding: 4px 2px;
                box-shadow: none !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                -webkit-print-color-adjust: exact !important; color-adjust: exact !important;
            }

            #studentTable th:nth-child(1) { background-color: var(--gradient-start) !important; }
            #studentTable th:nth-child(2) { background-color: var(--glow-color) !important; }
            #studentTable th:nth-child(3) { background-color: #17a2b8 !important; }
            #studentTable th:nth-child(4) { background-color: #ffc107 !important; color: black !important; }
            #studentTable th:nth-child(5) { background-color: var(--gradient-end) !important; color: black !important; }
            #studentTable th:nth-child(6) { background-color: #3366ff !important; }
            #studentTable th:nth-child(7) { background-color: #4caf50 !important; }
            #studentTable th:nth-child(8) { background-color: #f44336 !important; }

            #wowTable th:nth-child(1) { background-color: var(--gradient-start) !important; }
            #wowTable th:nth-child(2) { background-color: var(--glow-color) !important; }
            #wowTable th:nth-child(3) { background-color: #17a2b8 !important; }
            #wowTable th:nth-child(4) { background-color: #ffc107 !important; color: black !important; }
            #wowTable th:nth-child(5) { background-color: var(--gradient-end) !important; color: black !important; }
            #wowTable th:nth-child(6) { background-color: #FF5722 !important; }
            #wowTable th:nth-child(7) { background-color: #009688 !important; }
            #wowTable th:nth-child(8) { background-color: #FFC107 !important; }

            #payDetailsTable th:nth-child(1) { background-color: #f44336 !important; }
            #payDetailsTable th:nth-child(2) { background-color: var(--gradient-start) !important; }
            #payDetailsTable th:nth-child(3) { background-color: var(--glow-color) !important; }
            #payDetailsTable th:nth-child(4) { background-color: #17a2b8 !important; }
            #payDetailsTable th:nth-child(5) { background-color: #ffc107 !important; color: black !important; }
            #payDetailsTable th:nth-child(6) { background-color: var(--gradient-end) !important; color: black !important; }
            #payDetailsTable .month-sub-header, #pDetailsTableFullYear .month-sub-header { background-color: #e0e0e0 !important; color: black !important; }
            .admission-status { color: black !important; }

            #pDetailsTableFullYear th:nth-child(1) { background-color: #f44336 !important; }
            #pDetailsTableFullYear th:nth-child(2) { background-color: var(--gradient-start) !important; }
            #pDetailsTableFullYear th:nth-child(3) { background-color: var(--glow-color) !important; }

            #attendanceTable th:nth-child(1) { background-color: #dc3545 !important; }
            #attendanceTable th:nth-child(2) { background-color: var(--gradient-start) !important; }
            #attendanceTable th:nth-child(3) { background-color: var(--glow-color) !important; }
            #attendanceTable .date-sub-header { background-color: #e0e0e0 !important; color: black !important; }

            .booking-table th {
                color: white !important; font-weight: 700; border: 1px solid #000 !important; padding: 4px 2px;
                box-shadow: none !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                -webkit-print-color-adjust: exact !important; color-adjust: exact !important;
                background-color: var(--gradient-end) !important;
            }
            .booking-table th:nth-child(1) { background-color: var(--gradient-start) !important; }

            #studentTable td, #wowTable td, .booking-table td, #payDetailsTable td, #attendanceTable td, #pDetailsTableFullYear td {
                background: white !important; color: black !important; border: 1px solid #000 !important; padding: 4px 2px;
                white-space: normal; -webkit-print-color-adjust: exact !important; color-adjust: exact !important;
            }

            #studentTable tbody tr:nth-child(odd), #wowTable tbody tr:nth-child(odd), .booking-table tbody tr:nth-child(odd), #payDetailsTable tbody tr:nth-child(odd), #attendanceTable tbody tr:nth-child(odd), #pDetailsTableFullYear tbody tr:nth-child(odd) {
                background-color: #f9f9f9 !important; -webkit-print-color-adjust: exact !important; color-adjust: exact !important;
            }

            @page { size: A4; margin: 0; }
        }

        @keyframes colorShift { 0% { filter: hue-rotate(0deg); } 100% { filter: hue-rotate(360deg); } }
        .header-text { text-align: center; margin-bottom: 35px; font-weight: 900; text-shadow: 0 0 10px var(--glow-color); }
        .header-text h2 { margin: 0; font-size: 1.6rem; color: var(--text-color); letter-spacing: 1px; opacity: 0.8; }
        .header-text h1 { margin: 5px 0 0 0; font-size: 3rem; letter-spacing: 4px; background: linear-gradient(45deg, var(--glow-color), var(--gradient-end)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: colorShift 5s infinite alternate; }
        .tab-buttons { display: flex; justify-content: space-between; margin-bottom: 30px; border-radius: 10px; padding: 5px; background: var(--input-bg); }
        .tab-button { flex-grow: 1; padding: 12px; border: none; border-radius: 8px; background: transparent; color: rgba(255, 255, 255, 0.6); font-size: 1rem; font-weight: 700; cursor: pointer; transition: all 0.3s ease; }
        .tab-button.active { background: linear-gradient(45deg, var(--glow-color), var(--gradient-end)); color: var(--text-color); box-shadow: 0 4px 15px rgba(255, 42, 109, 0.4); }
        .input-group { margin-bottom: 25px; position: relative; }
        .input-group input { width: 100%; padding: 15px 10px 15px 45px; background: var(--input-bg); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 10px; color: var(--text-color); font-size: 1rem; box-sizing: border-box; transition: border-color 0.3s ease, box-shadow 0.3s ease; }
        .input-group input:focus { outline: none; border-color: var(--gradient-end); box-shadow: 0 0 10px var(--gradient-end); }
        .input-group i { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: var(--glow-color); font-size: 1.1rem; }
        .login-btn-final { width: 100%; padding: 15px; border: none; border-radius: 10px; background: linear-gradient(45deg, var(--gradient-start), var(--gradient-end)); color: var(--text-color); font-size: 1.2rem; font-weight: 700; cursor: pointer; transition: all 0.3s ease; box-shadow: 0 5px 20px rgba(0, 188, 212, 0.4); }
        .login-btn-final:hover { opacity: 0.9; transform: scale(1.02); box-shadow: 0 5px 25px var(--glow-color); }
        .error-message { color: var(--glow-color); text-align: center; margin-top: 20px; font-weight: 700; text-shadow: 0 0 5px var(--glow-color); }

        @media (max-width: 500px) {
            .login-container { padding: 30px 20px; }
            .header-text h1 { font-size: 2.5rem; }

            .action-buttons-footer {
                flex-wrap: wrap;
                gap: 10px;
                justify-content: center;
            }
            .action-buttons-footer .panel-title { display: none; }
            .back-btn, .print-btn, #toggleFormBtn {
                flex-grow: 1; text-align: center; min-width: 120px;
            }

            .button-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr) !important;
                gap: 15px;
            }
            .dashboard-btn {
                padding: 15px 5px;
                font-size: 0.9rem;
                min-height: 100px;
            }
            .dashboard-btn i { font-size: 1.2rem; margin-bottom: 5px; }

            #payActionPanel .action-button-grid {
                flex-direction: column; gap: 20px; align-items: center;
            }
            #payActionPanel .action-button-grid .dashboard-btn { width: 90%; }

            #calendarGridContainer {
                gap: 3px;
                padding: 5px;
            }
            .date-box {
                aspect-ratio: 1 / 1.1;
                font-size: 0.7rem;
            }
            .date-box-header { font-size: 1em; }
            .day-label { font-size: 0.75rem; padding: 2px; }
            #attendanceTable, #detailedAttendanceTable { min-width: 100%; font-size: 0.8rem; }
            .summary-details { flex-direction: column; gap: 10px; }
            .summary-details > div { border-left: none !important; border-top: 1px solid rgba(255,255,255,0.2); width: 80%; padding-top: 5px; }
        }
        
        #qrCodeImage {
            max-width: 300px;
            margin: 20px auto;
            display: block;
            border: 2px solid var(--gradient-end);
            border-radius: 10px;
            padding: 10px;
            background: white;
        }
        
        .loading {
            text-align: center;
            color: var(--gradient-end);
            font-size: 1.2rem;
            margin: 20px;
        }
        
        video {
            width: 100%;
            max-width: 400px;
            border-radius: 10px;
            margin: 10px auto;
            display: block;
        }
    </style>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
    <script src="https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"></script>
</head>
<body>
    <!-- Modal Overlays -->
    <div class="modal-overlay" id="paymentModal">
        <div class="modal-content">
            <div class="modal-header" id="modalHeader">Payment for [Month Year]</div>
            <div class="modal-info">
                <p>Student: <strong id="modalStudentName"></strong></p>
                <p>Required Payment: <strong id="modalRequiredAmount">₹0</strong></p>
            </div>
            <form id="paymentForm">
                <input type="hidden" id="modalMobile">
                <input type="hidden" id="modalYear">
                <input type="hidden" id="modalMonth">
                <div class="modal-options">
                    <label>
                        <input type="radio" name="paymentOption" value="full" checked id="fullPaymentRadio">
                        Full Payment: <strong id="fullPaymentAmountDisplay">₹0</strong>
                    </label>
                    <label>
                        <input type="radio" name="paymentOption" value="partial" id="partialPaymentRadio">
                        Fill Payment:
                        <input type="number" id="partialPaymentAmount" class="modal-input" placeholder="Enter Amount Paid" min="1" required disabled>
                    </label>
                    <input type="password" id="adminPaymentPassword" class="modal-input" placeholder="Admin Password" required style="margin-top: 20px;">
                </div>
                <button type="submit" class="modal-submit-btn">SUBMIT PAYMENT</button>
            </form>
        </div>
    </div>

    <div class="modal-overlay" id="paymentOverrideModal">
        <div class="modal-content">
            <div class="modal-header">Payment Override for <span id="overrideStudentName"></span></div>
            <p style="text-align: center;">Current Shifts: <strong id="overrideCurrentShifts">0</strong> | Default Rate: ₹<strong id="overrideDefaultRate">300</strong></p>
            <form id="paymentOverrideForm">
                <input type="hidden" id="overrideMobile">
                <div style="padding: 10px 0; border-top: 1px solid rgba(255,255,255,0.2); margin-top: 10px;">
                    <h4 style="color: var(--gradient-end); margin-top: 0;">1. Per-Shift Rate Override</h4>
                    <label style="font-weight: normal;">
                        New Rate per Shift:
                        <input type="number" id="newPerShiftRate" class="modal-input" placeholder="e.g., 250" min="0">
                    </label>
                    <p style="font-size: 0.8rem; color: #aaa; margin-bottom: 0;">(Leave blank to use default or Fixed Total.)</p>
                </div>
                <div style="padding: 10px 0; border-top: 1px solid rgba(255,255,255,0.2); margin-top: 10px;">
                     <h4 style="color: var(--gradient-end); margin-top: 0;">2. Fixed Total Payment</h4>
                    <label style="font-weight: normal;">
                        Total Payment for Current Shifts (<span id="totalShiftCount"></span>):
                        <input type="number" id="fixedTotalAmount" class="modal-input" placeholder="e.g., 500" min="0">
                    </label>
                    <p style="font-size: 0.8rem; color: #aaa; margin-bottom: 0;">(Overrides Per-Shift rate. Leave blank for rate calculation.)</p>
                </div>
                <input type="password" id="adminOverridePassword" class="modal-input" placeholder="Admin Password" required style="margin-top: 20px;">
                <button type="submit" class="modal-submit-btn">SAVE OVERRIDE</button>
                <button type="button" id="clearOverrideBtn" class="modal-submit-btn" style="background: #dc3545; margin-top: 10px;">CLEAR ALL OVERRIDES</button>
            </form>
        </div>
    </div>

    <div class="modal-overlay" id="studentActionModal">
        <div class="modal-content" id="studentActionContent" style="max-width: 500px;">
            <div class="modal-header" id="studentActionHeader">Student Actions</div>
            <p class="student-name-hero" id="studentActionName" style="text-align: center; margin-bottom: 30px; font-size: 1.5rem;"></p>
            <div id="actionOptions"></div>
            <form id="replaceStudentForm" style="display: none; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.2);">
                <input type="hidden" id="replaceMobileTarget">
                <input type="hidden" id="replaceOriginalIndex">
                <h4 style="color: var(--gradient-end); margin-top: 0;">Replace / Edit Student Data</h4>
                 <input type="text" id="replaceFullName" class="modal-input" placeholder="Full Name" required>
                 <input type="text" id="replaceFatherName" class="modal-input" placeholder="Father Name" required>
                 <input type="text" id="replaceAddress" class="modal-input" placeholder="Address" required>
                 <input type="tel" id="replaceMobileNumber" class="modal-input" placeholder="Mobile Number (10 digits)" required minlength="10" maxlength="10">
                 <input type="date" id="replaceAdmissionDate" class="modal-input" required>
                 <input type="password" id="replaceAdminPassword" class="modal-input" placeholder="Admin Password" required style="margin-top: 10px;">
                <button type="submit" class="modal-submit-btn">SAVE CHANGES / REPLACE</button>
            </form>
            <div class="action-buttons-footer" style="justify-content: center;">
                <button class="modal-action-btn" id="closeStudentActionModal" type="button" style="width: 100%; background: none; border: 2px solid var(--gradient-end); color: var(--gradient-end);">
                    <i class="fas fa-times"></i> Close
                </button>
            </div>
        </div>
    </div>

    <!-- Login Panel -->
    <div class="login-container" id="loginPanel">
        <div class="header-text">
            <h2>Library Work</h2>
            <h1>Automate</h1>
        </div>
        <div class="tab-buttons">
            <button class="tab-button active" id="owner-tab">Owner Login</button>
            <button class="tab-button" id="student-tab">Student Login</button>
        </div>
        <form id="loginForm">
            <input type="hidden" id="loginType" value="owner">
            <div class="input-group">
                <i class="fas fa-mobile-alt"></i>
                <input type="text" id="mobile" placeholder="Mobile Number" required>
            </div>
            <div class="input-group">
                <i class="fas fa-lock"></i>
                <input type="password" id="password" placeholder="Password" required>
            </div>
            <button type="submit" class="login-btn-final" id="loginSubmitBtn">OWNER LOGIN</button>
            <p id="errorMsg" class="error-message" style="display: none;"></p>
        </form>
    </div>

    <!-- Main Panel -->
    <div class="main-panel" id="mainPanel" style="display: none;">
        <!-- Dashboard Panel -->
        <div class="main-panel-content" id="dashboardPanel">
            <div class="welcome-header">
                <h2 id="welcomeText">Welcome</h2>
                <h1 id="welcomeUser"></h1>
                <p>Library Work Automate Dashboard</p>
            </div>
            <div class="button-grid">
                <button class="dashboard-btn" id="studentsDataBtn" style="background: linear-gradient(135deg, #007bff, #00bcd4);">
                    <i class="fas fa-users"></i>
                    Students Data
                </button>
                <button class="dashboard-btn" id="wowBtn" style="background: linear-gradient(135deg, var(--gradient-start), var(--glow-color));">
                    <i class="fas fa-magic"></i>
                    WOW
                </button>
                <button class="dashboard-btn" id="seatGraphBtn" style="background: linear-gradient(135deg, #ff9800, #ffc107);">
                    <i class="fas fa-chart-bar"></i>
                    Graph
                </button>
                <button class="dashboard-btn" id="payDetailsBtn" style="background: linear-gradient(135deg, #dc3545, var(--glow-color));">
                    <i class="fas fa-wallet"></i>
                    Pay Details
                </button>
                <button class="dashboard-btn" id="qrLocationBtn" style="background: linear-gradient(135deg, #009688, #00bcd4);">
                    <i class="fas fa-map-marked-alt"></i>
                    QR & LOCATION
                </button>
                <button class="dashboard-btn" id="attendanceBtn">
                    <i class="fas fa-calendar-check"></i>
                    Attendance Log
                </button>
                <button class="dashboard-btn" id="makePaymentBtn" style="background: linear-gradient(135deg, #4caf50, #28a745);">
                    <i class="fas fa-wallet"></i>
                    Make Payment
                </button>
            </div>
            <button class="logout-btn" id="logoutBtn">LOGOUT</button>
        </div>

        <!-- Student Dashboard Panel -->
        <div class="main-panel-content" id="studentDashboardPanel" style="display: none;">
            <div class="student-welcome-card">
                <div class="welcome-sub-text">Welcome Back</div>
                <div class="student-name-hero" id="studentWelcomeName">Student Name</div>
                <div class="seat-badge">
                     <i class="fas fa-chair"></i>
                     <span id="studentSeatInfo">Seat: N/A | Shift: N/A</span>
                </div>
            </div>
            <div class="button-grid" style="grid-template-columns: 1fr; gap: 20px;">
                <button class="dashboard-btn" id="studentAttendanceBtn" style="background: linear-gradient(135deg, #17a2b8, #00bcd4);">
                    <i class="fas fa-camera"></i>
                    Mark Attendance
                </button>
                <button class="dashboard-btn" id="studentPaymentBtn" style="background: linear-gradient(135deg, #4caf50, #28a745);">
                    <i class="fas fa-wallet"></i>
                    Online Payment
                </button>
                <button class="dashboard-btn" id="studentHistoryBtn" style="background: linear-gradient(135deg, #ff9800, #ffc107);">
                    <i class="fas fa-history"></i>
                    Attendance History
                </button>
            </div>
            <button class="logout-btn" id="studentLogoutBtn">LOGOUT</button>
        </div>

        <!-- Student View Panel -->
        <div class="main-panel-content" id="studentViewPanel" style="display: none;">
            <h3 style="margin-top: 0; color: var(--glow-color);" id="printHeading">Registered Students (Airtable Style)</h3>
            <div class="data-table-container">
                <table id="studentTable">
                    <thead>
                        <tr>
                            <th>S.No.</th>
                            <th>Full Name</th>
                            <th>Father Name</th>
                            <th>Address</th>
                            <th>Mobile No.</th>
                            <th>Admission Date</th>
                            <th>User Name</th>
                            <th>Password</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
            </div>
            <div class="student-header-controls"></div>
            <form id="studentForm">
                <input type="text" id="fullName" placeholder="Full Name" required>
                <input type="text" id="fatherName" placeholder="Father Name" required>
                <input type="text" id="address" placeholder="Address" required>
                <input type="tel" id="mobileNumber" placeholder="Mobile Number (10 digits)" required minlength="10" maxlength="10">
                <input type="date" id="admissionDate" required>
                <button type="submit" class="submit-data-btn">ADD NEW STUDENT</button>
            </form>
            <div class="action-buttons-footer">
                <button class="back-btn" id="backToDashboardBtn"><i class="fas fa-arrow-left"></i> Back</button>
                <button id="toggleFormBtn" type="button"><i class="fas fa-plus"></i> Add New</button>
                <button class="print-btn" onclick="window.print()"><i class="fas fa-print"></i> Print</button>
            </div>
        </div>

        <!-- WOW Panel -->
        <div class="main-panel-content" id="wowViewPanel" style="display: none;">
            <h3 style="margin-top: 0; color: var(--glow-color);" id="wowPrintHeading">WOW Seat Allocation & Booking</h3>
            <div class="data-table-container">
                <table id="wowTable">
                    <thead>
                        <tr>
                            <th style="width: 4%;">Seat No</th>
                            <th style="width: 14%;">Full Name</th>
                            <th style="width: 14%;">Father Name</th>
                            <th style="width: 14%;">Address</th>
                            <th style="width: 12%;">Mobile No.</th>
                            <th style="width: 12%;">Batch Time (Shifts)</th>
                            <th style="width: 10%;">Shifts</th>
                            <th style="width: 10%;">Payment</th>
                        </tr>
                    </thead>
                    <tbody id="wowTableBody"></tbody>
                </table>
            </div>
            <div class="action-buttons-footer">
                <button class="back-btn" id="backFromWowBtn"><i class="fas fa-arrow-left"></i> Back</button>
                <button class="print-btn" onclick="window.print()"><i class="fas fa-print"></i> Print WOW</button>
            </div>
        </div>

        <!-- Seat Graph Panel -->
        <div class="main-panel-content" id="seatGraphPanel" style="display: none;">
            <div style="padding: 10px 0;">
                <h3 style="margin-top: 0; color: var(--gradient-start);" id="seatPrintHeading">लाइब्रेरी सीट बुकिंग डैशबोर्ड (Graph)</h3>
            </div>
            <div class="controls" id="adminControls">
                <label for="seatCount">कुल सीटें सेट करें (1-500):</label>
                <input type="number" id="seatCount" min="1" max="500" value="50">
                <button id="setSeatsButton">लागू करें (Apply)</button>
            </div>
            <div class="data-table-container">
                <table class="booking-table" id="bookingTable">
                    <thead>
                        <tr>
                            <th style="width: 10%;">सीट नं.</th>
                            <th style="width: 22.5%;">शिफ्ट 1 (6:00 AM - 10:00 AM)</th>
                            <th style="width: 22.5%;">शिफ्ट 2 (10:00 AM - 2:00 PM)</th>
                            <th style="width: 22.5%;">शिफ्ट 3 (2:00 PM - 6:00 PM)</th>
                            <th style="width: 22.5%;">शिफ्ट 4 (6:00 PM - 10:00 PM)</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
            </div>
            <div class="action-buttons-footer">
                <button class="back-btn" id="backFromSeatsBtn"><i class="fas fa-arrow-left"></i> Back</button>
                <button class="print-btn" onclick="window.print()"><i class="fas fa-print"></i> Print Seats</button>
            </div>
        </div>

        <!-- Pay Details Panel -->
        <div class="main-panel-content" id="payDetailsPanel" style="display: none;">
            <h3 style="margin-top: 0; color: #f44336;">Payment Due Details</h3>
            <div class="data-table-container">
                <table id="payDetailsTable">
                    <thead>
                        <tr id="payDetailsHeaderRow"></tr>
                        <tr id="payDetailsSubHeaderRow"></tr>
                    </thead>
                    <tbody id="payDetailsTableBody"></tbody>
                </table>
            </div>
            <div class="action-buttons-footer">
                <button class="back-btn" id="backFromPayDetailsBtn"><i class="fas fa-arrow-left"></i> Back</button>
                <div class="panel-title">Due Details</div>
                <button class="print-btn" onclick="window.print()"><i class="fas fa-print"></i> Print</button>
            </div>
        </div>

        <!-- Settings Panel (QR & GPS) -->
        <div class="main-panel-content" id="settingsPanel" style="display: none;">
            <div class="welcome-header" style="margin-bottom: 20px;">
                <h2 style="font-size: 2rem;">QR/GPS Settings</h2>
                <p>Set Library QR Code and Geolocation</p>
            </div>
            <div class="button-grid" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));">
                <button class="dashboard-btn" id="generateQRBtn" style="background: linear-gradient(135deg, var(--gradient-start), #00bcd4);">
                    <i class="fas fa-qrcode"></i>
                    Generate/Print QR Code
                </button>
                <button class="dashboard-btn" id="setLocationBtn" style="background: linear-gradient(135deg, #009688, #4caf50);">
                    <i class="fas fa-map-marker-alt"></i>
                    Set GPS Location
                </button>
            </div>
            <div id="qrCodeContainer" style="display: none; text-align: center; margin-top: 30px;">
                <img id="qrCodeImage" alt="Library QR Code">
                <p style="color: var(--text-color); margin-top: 10px;">Scan this QR code for attendance</p>
            </div>
            <div class="action-buttons-footer" style="justify-content: flex-start; margin-top: 30px;">
                <button class="back-btn" id="backFromSetupBtn"><i class="fas fa-arrow-left"></i> Back to Dashboard</button>
            </div>
        </div>

        <!-- Attendance Panel -->
        <div class="main-panel-content" id="attendanceViewPanel" style="display: none;">
            <h3 style="margin-top: 0; color: #17a2b8;">Student Attendance Details</h3>
            <div id="attendanceLogPanel">
                <div class="data-table-container">
                    <table id="attendanceTable">
                        <thead>
                            <tr id="attendanceHeaderRow"></tr>
                            <tr id="attendanceSubHeaderRow"></tr>
                        </thead>
                        <tbody id="attendanceTableBody"></tbody>
                    </table>
                </div>
                <div class="action-buttons-footer">
                    <button class="back-btn" id="backFromAttendanceLogBtn"><i class="fas fa-arrow-left"></i> Back to Dashboard</button>
                    <div class="panel-title">In Room</div>
                    <button class="print-btn" onclick="window.print()"><i class="fas fa-print"></i> Print Log</button>
                </div>
            </div>
            <div id="detailedAttendancePanel" style="display: none;">
                <div id="attendanceSummaryPanel">
                    <div class="summary-header" id="summaryStudentName"></div>
                    <div class="summary-details">
                        <div class="summary-count-box" style="color: var(--glow-color);">
                            Absent Days: <span id="summaryAbsentCount">0</span>
                        </div>
                        <div style="border-left: 1px solid rgba(255, 255, 255, 0.5); height: 30px;"></div>
                        <div class="summary-count-box" style="color: var(--gradient-start);">
                            Present Days: <span id="summaryPresentCount">0</span>
                        </div>
                    </div>
                </div>
                <div class="data-table-container" style="max-height: 70vh;">
                     <h4 style="color: var(--gradient-end); text-align: center; margin-bottom: 10px;" id="calendarMonthTitle"></h4>
                     <div id="calendarGridContainer">
                        <div class="day-label">Sun</div>
                        <div class="day-label">Mon</div>
                        <div class="day-label">Tue</div>
                        <div class="day-label">Wed</div>
                        <div class="day-label">Thu</div>
                        <div class="day-label">Fri</div>
                        <div class="day-label">Sat</div>
                     </div>
                </div>
                <div class="action-buttons-footer">
                    <button class="back-btn" id="backToLogBtn"><i class="fas fa-arrow-left"></i> Back to Log</button>
                    <div class="panel-title" id="detailedPanelTitle">Monthly Details</div>
                    <button class="print-btn" onclick="window.print()"><i class="fas fa-print"></i> Print Details</button>
                </div>
            </div>
        </div>

        <!-- Payment Action Panel -->
        <div class="main-panel-content" id="payActionPanel" style="display: none;">
             <div class="welcome-header" style="margin-bottom: 20px;">
                <h2 style="font-size: 2rem;">Payment Actions</h2>
                <p>Select the desired action</p>
            </div>
            <div class="action-button-grid">
                <button class="dashboard-btn" id="pDetailsBtn">
                    <i class="fas fa-file-invoice"></i>
                    P Details
                </button>
                <button class="dashboard-btn" id="pPrintBtn">
                    <i class="fas fa-print"></i>
                    P Print
                </button>
            </div>
             <div class="action-buttons-footer" style="justify-content: flex-start;">
                <button class="back-btn" id="backFromPayActionBtn"><i class="fas fa-arrow-left"></i> Back</button>
            </div>
        </div>

        <!-- P Details Panel -->
        <div class="main-panel-content" id="pDetailsPanel" style="display: none;">
            <h3 style="margin-top: 0; color: #f44336;">Detailed Payment Marking</h3>
            <div class="data-table-container">
                <table id="pDetailsTableFullYear">
                    <thead>
                        <tr id="pDetailsHeaderRowFullYear"></tr>
                        <tr id="pDetailsSubHeaderRowFullYear"></tr>
                    </thead>
                    <tbody id="pDetailsTableBodyFullYear"></tbody>
                </table>
            </div>
            <div class="action-buttons-footer">
                <button class="back-btn" id="backFromPDetailsBtn"><i class="fas fa-arrow-left"></i> Back</button>
                <div class="panel-title">Payment Marking</div>
                <button class="print-btn" onclick="window.print()"><i class="fas fa-print"></i> Print</button>
            </div>
        </div>

        <!-- Student Payment Panel -->
        <div class="main-panel-content" id="studentPaymentPanel" style="display: none;">
            <div class="welcome-header">
                <h2 style="font-size: 2rem;">Your Due Payments</h2>
            </div>
            <div id="dueMonthsContainer"></div>
            <button class="login-btn-final" id="proceedToPayBtn">Proceed to Pay (Total: ₹0)</button>
            <div class="action-buttons-footer" style="justify-content: flex-start; margin-top: 10px;">
                <button class="back-btn" id="backFromStudentPaymentBtn"><i class="fas fa-arrow-left"></i> Back</button>
            </div>
        </div>
    </div>

    <script src="/static/app.js"></script>
</body>
</html>`
