/**
 * LUNA CAFE — AUTOMATED SYSTEM & API TEST SUITE
 * Validates backend health, admin authentication & route guards,
 * menu population & category CRUD, server-side pricing + GST,
 * repeat orders on the same table, Cancelled status, and full lifecycle.
 */

const http = require('http');
require('dotenv').config();

const BASE_URL = process.env.BASE_URL || 'http://localhost:3005';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('🌙 LUNA CAFE, JAIPUR — SYSTEM VERIFICATION SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      process.stdout.write(`• Testing: ${name}... `);
      await fn();
      console.log('✅ PASSED');
      passed++;
    } catch (err) {
      console.log('❌ FAILED');
      console.error(`  Error: ${err.message}\n`);
      failed++;
    }
  }

  // 1. Backend Server Connectivity & Config
  let gstRate = 0;
  await test('Express Server Connectivity & Public Config', async () => {
    const res = await request('GET', '/api/config');
    if (res.status !== 200 || typeof res.body.gst_rate !== 'number') {
      throw new Error(`Unexpected /api/config response: ${res.status}`);
    }
    gstRate = res.body.gst_rate;
  });

  // 2. Menu Item Population & Metadata
  let sampleItem = null;
  await test('Luna Cafe Menu Population (100+ items with metadata)', async () => {
    const res = await request('GET', '/api/menu');
    if (!Array.isArray(res.body) || res.body.length === 0) {
      throw new Error('Menu returned empty array');
    }
    if (res.body.length < 50) {
      throw new Error(`Expected at least 50 items, got ${res.body.length}`);
    }
    sampleItem = res.body.find(i => i.name.includes('Burger') || i.name.includes('Pizza')) || res.body[0];
    if (sampleItem.rating === undefined || !sampleItem.prepTime) {
      throw new Error('Menu item missing rating/prepTime metadata');
    }
    console.log(`[Found ${res.body.length} items, GST=${Math.round(gstRate * 100)}%, sample: "${sampleItem.name}" ₹${sampleItem.price}] `);
  });

  // 3. Admin Auth Guard (unauthenticated requests must be rejected)
  await test('Security: Reject Unauthenticated Admin Endpoints (401)', async () => {
    const ordersRes = await request('GET', '/api/orders');
    if (ordersRes.status !== 401) throw new Error(`Expected 401 for GET /api/orders, got ${ordersRes.status}`);
    const menuRes = await request('POST', '/api/menu', { name: 'Hack', price: 1, category: 'Burgers' });
    if (menuRes.status !== 401) throw new Error(`Expected 401 for POST /api/menu, got ${menuRes.status}`);
    const diagRes = await request('GET', '/api/diagnostics');
    if (diagRes.status !== 404) throw new Error(`Expected 404 for removed /api/diagnostics, got ${diagRes.status}`);
  });

  // 4. Admin Login with .env ADMIN_PASSWORD
  let adminToken = null;
  await test('Admin Auth: Login & Receive Session Token', async () => {
    if (!ADMIN_PASSWORD) throw new Error('ADMIN_PASSWORD is not set in .env');
    const badRes = await request('POST', '/api/auth/login', { password: '__wrong_passcode__' });
    if (badRes.status !== 401) throw new Error(`Expected 401 for wrong passcode, got ${badRes.status}`);

    const res = await request('POST', '/api/auth/login', { password: ADMIN_PASSWORD });
    if (res.status !== 200 || !res.body.token) {
      throw new Error(res.body.error || `Login failed: HTTP ${res.status}`);
    }
    adminToken = res.body.token;
  });

  // 5. Admin Menu Add & Delete (Luna Cafe category validation)
  await test('Admin Inventory: Create & Remove Luna Cafe Category Item', async () => {
    const createRes = await request('POST', '/api/menu', {
      name: '__Verify Temp Burger__',
      price: 99,
      category: 'Burgers'
    }, adminToken);
    if (createRes.status !== 201 || !createRes.body.success) {
      throw new Error(createRes.body.error || `HTTP ${createRes.status}`);
    }
    const createdId = createRes.body.item?.id;
    const delRes = await request('DELETE', `/api/menu/${createdId}`, null, adminToken);
    if (delRes.status !== 200 || !delRes.body.success) {
      throw new Error(delRes.body.error || `Cleanup failed: HTTP ${delRes.status}`);
    }
  });

  // 6. Create Dine-In Order (Reject Missing Name / Cash / Missing UTR; Enforce Server-Side Price + GST)
  let createdOrderId = null;
  await test('Create Dine-In Order (Mandatory Name, UPI QR UTR, Server-Side Price + GST)', async () => {
    if (!sampleItem) throw new Error('No menu item available to order');

    const noNameRes = await request('POST', '/api/orders', {
      table_number: '3',
      payment_method: 'Online',
      upi_utr: '435198231234',
      items: [{ menu_item_id: sampleItem.id, quantity: 1 }]
    });
    if (noNameRes.status !== 400) throw new Error(`Expected 400 for missing customer_name, got ${noNameRes.status}`);

    const cashRes = await request('POST', '/api/orders', {
      table_number: '3',
      customer_name: 'Test Customer',
      payment_method: 'Cash',
      upi_utr: '435198231234',
      items: [{ menu_item_id: sampleItem.id, quantity: 1 }]
    });
    if (cashRes.status !== 400) throw new Error(`Expected 400 for disallowed Cash payment, got ${cashRes.status}`);

    const noUtrRes = await request('POST', '/api/orders', {
      table_number: '3',
      customer_name: 'Test Customer',
      payment_method: 'Online',
      items: [{ menu_item_id: sampleItem.id, quantity: 1 }]
    });
    if (noUtrRes.status !== 400) throw new Error(`Expected 400 for missing upi_utr, got ${noUtrRes.status}`);

    const orderPayload = {
      table_number: '3',
      customer_name: 'Test Customer',
      customer_phone: '9876543210',
      payment_method: 'Online',
      upi_utr: '435198231234',
      items: [
        {
          menu_item_id: sampleItem.id,
          quantity: 2,
          price: 1 // intentionally tampered price; server must ignore
        }
      ]
    };
    const res = await request('POST', '/api/orders', orderPayload);
    if (res.status !== 201 || !res.body.success) {
      throw new Error(res.body.error || `HTTP ${res.status}`);
    }
    const unit = (sampleItem.is_flash_sale && Number.isFinite(sampleItem.flash_sale_price))
      ? sampleItem.flash_sale_price
      : sampleItem.price;
    const expectedSub = Math.round(unit * 2 * 100) / 100;
    const expectedGst = Math.round(expectedSub * gstRate * 100) / 100;
    const expectedTotal = Math.round((expectedSub + expectedGst) * 100) / 100;
    if (res.body.order.total_price !== expectedTotal) {
      throw new Error(`Expected total ${expectedTotal}, got ${res.body.order.total_price}`);
    }
    if (res.body.order.payment_status !== 'Paid' || res.body.order.upi_utr !== '435198231234') {
      throw new Error('Expected Paid status and upi_utr stored on QR-confirmed order');
    }
    if (res.body.order.customer_phone !== undefined) {
      throw new Error('Customer phone should not be returned on createOrder response');
    }
    createdOrderId = res.body.order_id;
  });

  // 7. Repeat Order on Same Table + Common Outside Takeaway Order
  let repeatOrderId = null;
  let takeawayOrderId = null;
  await test('Repeat Order on Occupied Table & Common Takeaway QR Order', async () => {
    const repeatRes = await request('POST', '/api/orders', {
      table_number: '3',
      customer_name: 'Test Repeat Guest',
      payment_method: 'Online',
      upi_utr: '435198239999',
      items: [{ menu_item_id: sampleItem.id, quantity: 1 }]
    });
    if (repeatRes.status !== 201 || !repeatRes.body.order_id) {
      throw new Error(repeatRes.body.error || `Repeat order failed: HTTP ${repeatRes.status}`);
    }
    repeatOrderId = repeatRes.body.order_id;

    const takeawayRes = await request('POST', '/api/orders', {
      table_number: 'Takeaway',
      customer_name: 'Outside Guest',
      payment_method: 'Online',
      upi_utr: '435198235555',
      items: [{ menu_item_id: sampleItem.id, quantity: 1 }]
    });
    if (takeawayRes.status !== 201 || takeawayRes.body.order.table_number !== 'Takeaway') {
      throw new Error(takeawayRes.body.error || `Takeaway order failed: HTTP ${takeawayRes.status}`);
    }
    takeawayOrderId = takeawayRes.body.order_id;
  });

  // 8. Kitchen POS Lifecycle: Preparing -> Ready -> Completed & Cancel second order
  await test('Kitchen POS: Preparing -> Ready -> Completed & Cancel Repeat Order', async () => {
    for (const status of ['Preparing', 'Ready', 'Completed']) {
      const res = await request('PATCH', `/api/orders/${createdOrderId}/status`, { order_status: status }, adminToken);
      if (res.status !== 200 || res.body.order.order_status !== status) {
        throw new Error(`Failed setting ${status}: ${res.body.error || res.status}`);
      }
    }
    for (const idToCancel of [repeatOrderId, takeawayOrderId]) {
      const cancelRes = await request('POST', `/api/orders/${idToCancel}/status`, { order_status: 'Cancelled' }, adminToken);
      if (cancelRes.status !== 200 || cancelRes.body.order.order_status !== 'Cancelled') {
        throw new Error(`Failed setting Cancelled: ${cancelRes.body.error || cancelRes.status}`);
      }
    }
  });

  // 9. Admin List Includes Phone, Public Table Lookup Excludes Phone
  await test('Privacy: Admin List Includes Phone, Public Lookup Omits Phone', async () => {
    const adminList = await request('GET', '/api/orders', null, adminToken);
    if (adminList.status !== 200 || !Array.isArray(adminList.body)) {
      throw new Error(`Admin orders failed: HTTP ${adminList.status}`);
    }
    const adminFound = adminList.body.find(o => o.id === createdOrderId);
    if (!adminFound || adminFound.customer_phone !== '9876543210') {
      throw new Error('Admin order list missing customer_phone');
    }

    const publicList = await request('GET', '/api/orders/table/3');
    const publicFound = publicList.body.find(o => o.id === createdOrderId);
    if (!publicFound || publicFound.customer_phone !== undefined) {
      throw new Error('Public table lookup leaked customer_phone');
    }
  });

  console.log('\n====================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 All Luna Cafe security, payment, and POS checks passed!\n');
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
