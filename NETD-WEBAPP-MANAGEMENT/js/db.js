/**
 * NETD IT MANAGEMENT SYSTEM - DATA & CLOUDFLARE D1 ADAPTER (v2.5)
 * Handles local persistence, Cloudflare D1 REST sync, continuous SKU generator,
 * profit margin calculations, IT service jobs, and full CRUD.
 */

const DB_STORAGE_KEY = 'netd_it_database_v2_5';
const CF_CONFIG_KEY = 'netd_cf_d1_config_v2';

// ----------------------------------------------------------------------------
// BLACKLISTED MOCK / DEMO IDS (ຫ້າມນຳເຂົ້າ ຫຼື ກູ້ຄືນມາໃນຖານຂໍ້ມູນຈິງຢ່າງເດັດຂາດ)
// ----------------------------------------------------------------------------
const ALL_MOCK_IDS = new Set([
  // Dummy Employees
  'emp_01', 'emp_02', 'emp_03', 'emp_04',
  // Dummy Customers
  'cust_01', 'cust_02', 'cust_03', 'cust_04', 'cust_05',
  // Dummy Suppliers
  'sup_01', 'sup_02', 'sup_03',
  // Dummy Developed Systems
  'devsys_01', 'devsys_02',
  // Legacy Products & Serials
  'prod_01', 'prod_02', 'prod_03', 'prod_04', 'prod_05', 'prod_06', 'prod_07', 'prod_08',
  'sn_01', 'sn_02', 'sn_03', 'sn_04', 'sn_05', 'sn_06', 'sn_07', 'sn_08',
  // Legacy Projects & Tasks & Jobs
  'proj_01', 'proj_02', 'proj_03',
  'task_01', 'task_02', 'task_03',
  'job_01', 'job_02', 'job_03', 'job_04',
  // Legacy Documents & Transactions
  'doc_qt_01', 'doc_inv_01', 'doc_pos_01',
  'tx_01', 'tx_02', 'tx_03', 'tx_04', 'tx_05', 'tx_06'
]);

// ----------------------------------------------------------------------------
// INITIAL SEED DATA (ຂໍ້ມູນເລີ່ມຕົ້ນພາສາລາວ)
// ----------------------------------------------------------------------------
const DEFAULT_DATABASE = {
  settings: {
    id: 'setting_01',
    shopName: 'NETD IT Solutions & Services',
    shopNameLao: 'ເນັດດີ ໄອທີ ໂຊລູຊັ່ນ',
    shopSubtitle: 'ສູນບໍລິການຕິດຕັ້ງ ແລະ ຈັດຈຳໜ່າຍອຸປະກອນໄອທີຄົບວົງຈອນ',
    phone: '+856 20 5555 8888 / 021 456 789',
    email: 'info@netd-it.la',
    website: 'www.netditsolutions.com',
    address: 'ຖະໜົນ ໄກສອນ ພົມວິຫານ, ບ້ານ ໂພນສະອາດ, ເມືອງ ໄຊເສດຖາ, ນະຄອນຫຼວງວຽງຈັນ',
    taxId: 'TAX-0102030405-LA',
    currency: 'LAK',
    currencySymbol: '₭',
    taxRate: 7,
    logoUrl: 'Logo.png',
    bankName: 'ທະນາຄານການຄ້າຕ່າງປະເທດລາວ (BCEL)',
    bankAccountNo: '010-12-00-01234567-001',
    bankAccountName: 'NETD IT SOLUTIONS & SERVICES',
    bankQrUrl: '',
    supabaseUrl: 'https://qohxvisrdckmhegewpsx.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvaHh2aXNyZGNrbWhlZ2V3cHN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ0NjI5NTQsImV4cCI6MjExMDAzODk1NH0.ZbrCv1QcR22LvbTyhgp--Zfz4MTi0UCoDBpjKnrXJcQ',
    d1WorkerUrl: 'https://netd-manage-webapp.netditsolutions.workers.dev',
    d1DatabaseId: 'netd_it_management',
    syncMode: 'supabase',
    theme: 'dark', // 'dark' or 'light'
    lastSync: null
  },

  employees: [
    {
      id: 'emp_00',
      name: 'Mr. Chanh Xeng',
      username: 'chanh',
      password: 'p@ss4admin',
      role: 'admin',
      roleName: 'Admin (ເຈົ້າຂອງຮ້ານ)',
      position: 'ເຈົ້າຂອງຮ້ານ (Owner & Founder)',
      phone: '020 2920 4248',
      email: 'chanhtsheej93@gmail.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      status: 'active',
      joinedDate: '2026-11-01',
      address: 'ນະຄອນຫຼວງວຽງຈັນ',
      salary: 0,
      notes: 'ເຈົ້າຂອງຮ້ານ ແລະ ຜູ້ບໍລິຫານສູງສຸດ'
    }
  ],

  customers: [],

  categories: [
    {
      id: 'cat_cctv',
      code: 'CCTV',
      name: 'ລະບົບກ້ອງວົງຈອນປິດ (CCTV & Security)',
      description: 'ກ້ອງ IP Camera, NVR, PTZ, Switch PoE ແລະ ອຸປະກອນຮັກສາຄວາມປອດໄພ',
      icon: 'fa-video'
    },
    {
      id: 'cat_net',
      code: 'NET',
      name: 'ອຸປະກອນເຄືອຂ່າຍ (Network & WiFi)',
      description: 'Router, Access Point, PoE Switch, Firewall ແລະ ອຸປະກອນສື່ສານ',
      icon: 'fa-network-wired'
    },
    {
      id: 'cat_srv',
      code: 'SRV',
      name: 'ເຄື່ອງຄອມພິວເຕີ ແລະ ເຊີເວີ (Computers & Servers)',
      description: 'Server Rack/Tower, NAS Storage, PC Workstation, UPS',
      icon: 'fa-server'
    },
    {
      id: 'cat_pos',
      code: 'POS',
      name: 'ລະບົບຂາຍໜ້າຮ້ານ (POS & Peripherals)',
      description: 'ເຄື່ອງ POS Touchscreen, ເຄື່ອງພິມໃບບິນ, ເຄື່ອງຍິງບາໂຄດ, ລີ້ນຊັກເກັບເງິນ',
      icon: 'fa-cash-register'
    },
    {
      id: 'cat_cab',
      code: 'CAB',
      name: 'ສາຍສັນຍານ ແລະ ອຸປະກອນຕິດຕັ້ງ (Cabling & Accessories)',
      description: 'ສາຍ LAN CAT6, Fiber Optic, ຕູ້ Rack, Jack RJ45, Patch Panel',
      icon: 'fa-plug'
    }
  ],

  brands: [
    { id: 'br_hik', name: 'Hikvision', logoUrl: '', category: 'ລະບົບກ້ອງວົງຈອນປິດ (CCTV & Security)', contact: 'Hikvision Laos Authorized', warranty: 'ຮັບປະກັນ 24 ເດືອນ' },
    { id: 'br_dahua', name: 'Dahua Technology', logoUrl: '', category: 'ລະບົບກ້ອງວົງຈອນປິດ (CCTV & Security)', contact: 'Dahua Partner Laos', warranty: 'ຮັບປະກັນ 24 ເດືອນ' },
    { id: 'br_ubnt', name: 'Ubiquiti UniFi', logoUrl: '', category: 'ອຸປະກອນເຄືອຂ່າຍ (Network & WiFi)', contact: 'Ubiquiti Laos Official Partner', warranty: 'ຮັບປະກັນ 12 ເດືອນ' },
    { id: 'br_cisco', name: 'Cisco Systems', logoUrl: '', category: 'ອຸປະກອນເຄືອຂ່າຍ (Network & WiFi)', contact: 'Cisco Distributor Indochina', warranty: 'ຮັບປະກັນ 3 ປີ' },
    { id: 'br_mikrotik', name: 'MikroTik RouterBOARD', logoUrl: '', category: 'ອຸປະກອນເຄືອຂ່າຍ (Network & WiFi)', contact: 'MikroTik Certified Distributor', warranty: 'ຮັບປະກັນ 12 ເດືອນ' },
    { id: 'br_dell', name: 'Dell Technologies', logoUrl: '', category: 'ເຄື່ອງຄອມພິວເຕີ ແລະ ເຊີເວີ (Computers & Servers)', contact: 'Dell Laos ProSupport', warranty: 'ຮັບປະກັນ 3 ປີ' },
    { id: 'br_sunmi', name: 'Sunmi POS', logoUrl: '', category: 'ລະບົບຂາຍໜ້າຮ້ານ (POS & Peripherals)', contact: 'Sunmi Southeast Asia', warranty: 'ຮັບປະກັນ 12 ເດືອນ' }
  ],

  suppliers: [],

  projectCategories: [
    { id: 'pcat_cctv', name: 'ກ້ອງວົງຈອນປິດ', code: 'CCTV', color: 'emerald', description: 'ງານຕິດຕັ້ງລະບົບກ້ອງວົງຈອນປິດ' },
    { id: 'pcat_net', name: 'ລະບົບເຄືອຂ່າຍ (Network)', code: 'NET', color: 'sky', description: 'ງານຕິດຕັ້ງລະບົບ Wi-Fi, LAN ແລະ Network Infrastructure' },
    { id: 'pcat_srv', name: 'ລະບົບ Server & Cloud', code: 'SRV', color: 'indigo', description: 'Server, Storage NAS ແລະ ລະບົບສຳຮອງຂໍ້ມູນ' },
    { id: 'pcat_soft', name: 'ພັດທະນາເວັບໄຊ & ໂປຣແກຣມ', code: 'SOFT', color: 'purple', description: 'Custom Web Application, Mobile App ແລະ ERP' }
  ],

  itJobCategories: [
    { id: 'cat_hardware', key: 'hardware', name: 'ສ້ອມແປງ Hardware', description: 'ກວດເຊັກ ອຸປະກອນ Hardware / PC / Laptop', color: 'blue' },
    { id: 'cat_cctv_job', key: 'cctv', name: 'ຕິດຕັ້ງ/ແປງ CCTV', description: 'ຕິດຕັ້ງ ຫຼື ແກ້ໄຂລະບົບກ້ອງວົງຈອນປິດ', color: 'amber' },
    { id: 'cat_printer', key: 'printer', name: 'ແປງປຣິນເຕີ', description: 'ສ້ອມແປງ Printer / Scanner / POS', color: 'purple' },
    { id: 'cat_network', key: 'network', name: 'ວາງສາຍ Network', description: 'ຕິດຕັ້ງ Wi-Fi / LAN / CCTV', color: 'emerald' },
    { id: 'cat_software', key: 'software', name: 'Software / Windows', description: 'ລົງ Windows / License / ແກ້ໄວຣັສ', color: 'rose' }
  ],

  // Data tables initialized as clean empty arrays (Live data populated from Cloudflare D1 / Supabase)
  products: [],
  productSerials: [],
  purchaseOrders: [],
  documents: [],
  projects: [],
  tasks: [],
  itJobs: [],
  transactions: [],
  developedSystems: [],
  systemCustomers: [],
  clientSystems: [],
  activityLogs: []
};

// ----------------------------------------------------------------------------
// SUPABASE HELPERS & MAPPINGS
// ----------------------------------------------------------------------------
function toSnakeCase(str) {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

function toCamelCase(str) {
  return str.replace(/_([a-z0-9])/g, (_, g) => g.toUpperCase());
}

function objectToSnake(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  const res = {};
  for (const [k, v] of Object.entries(obj)) {
    res[toSnakeCase(k)] = v;
  }
  return res;
}

function objectToCamel(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  const res = {};
  for (const [k, v] of Object.entries(obj)) {
    res[toCamelCase(k)] = v;
  }
  return res;
}

function isDefaultPlaceholderImage(url) {
  if (!url || typeof url !== 'string') return true;
  const u = url.trim();
  if (u === '' || u === 'undefined' || u === 'null') return true;
  if (u.includes('photo-1557804506-669a67965ba0')) return true;
  if (u.includes('photo-1544197150-b99a580bb7a8')) return true;
  return false;
}

function toSnakeForRemote(table, record) {
  if (!record || typeof record !== 'object') return record;
  const snake = objectToSnake(record);

  if (table === 'settings') {
    delete snake.d1_database_id;
    delete snake.sync_mode;
  }

  if (table === 'employees') {
    // Only keep valid columns for public.employees schema
    if (snake.password_hash) {
      if (!snake.password) snake.password = snake.password_hash;
      delete snake.password_hash;
    }
    if (snake.username) {
      snake.username = String(snake.username).trim().toLowerCase();
    }
    if (snake.joined_date !== undefined) {
      if (!snake.joined_date || String(snake.joined_date).trim() === '') {
        snake.joined_date = new Date().toISOString().split('T')[0];
      }
    }
    if (snake.salary !== undefined) {
      snake.salary = parseFloat(snake.salary) || 0;
    }
    if (!snake.status) {
      snake.status = 'active';
    }
    if (!snake.role) {
      snake.role = 'technician';
    }
  }

  if (table === 'documents') {
    if (record.items) {
      if (Array.isArray(record.items)) {
        // Strip duplicate Base64 image blobs from items_json when productId/sku exists (export resolves from products cache)
        const slimItems = record.items.map(it => {
          if (!it || typeof it !== 'object') return it;
          const copy = { ...it };
          if (copy.productId || copy.sku) {
            if (typeof copy.imageUrl === 'string' && copy.imageUrl.startsWith('data:image/')) delete copy.imageUrl;
            if (typeof copy.image === 'string' && copy.image.startsWith('data:image/')) delete copy.image;
          }
          return copy;
        });
        snake.items_json = JSON.stringify(slimItems);
      } else {
        snake.items_json = String(record.items);
      }
    }
    delete snake.items;
    if (snake.valid_until && !snake.due_date) {
      snake.due_date = snake.valid_until;
    }
    if (snake.expected_date && !snake.due_date) {
      snake.due_date = snake.expected_date;
    }
    if (snake.date) {
      snake.doc_date = snake.date;
    }
    if (snake.due_date === '') snake.due_date = null;
    if (!snake.customer_id) snake.customer_id = 'cust_walk_in';
    if (!snake.customer_name) snake.customer_name = 'ລູກຄ້າທົ່ວໄປ';
    if (!snake.type && snake.doc_type) snake.type = snake.doc_type;
    if (!snake.doc_type && snake.type) snake.doc_type = snake.type;
    if (snake.total_amount === undefined && snake.grand_total !== undefined) snake.total_amount = snake.grand_total;
    if (snake.grand_total === undefined && snake.total_amount !== undefined) snake.grand_total = snake.total_amount;
    if (snake.subtotal === undefined && snake.grand_total !== undefined) snake.subtotal = snake.grand_total;

    // Delete non-standard schema columns so Supabase never throws PGRST204
    delete snake.valid_until;
    delete snake.expected_date;
    delete snake.shipping_cost;
    delete snake.supplier_id;
    delete snake.supplier_name;
    delete snake.profit;
    delete snake.cost_price;
    delete snake.cost;
    delete snake.tax;
    delete snake.discount_percent;
  }
  if (table === 'purchase_orders' || table === 'purchaseOrders') {
    if (record.items) {
      snake.items_json = typeof record.items === 'string' ? record.items : JSON.stringify(record.items);
    }
    delete snake.items;
    if (snake.expected_date === '') snake.expected_date = null;
    if (snake.total_amount === undefined && snake.grand_total !== undefined) snake.total_amount = snake.grand_total;
    if (snake.grand_total === undefined && snake.total_amount !== undefined) snake.grand_total = snake.total_amount;
    delete snake.grand_total;
  }
  if (table === 'projects') {
    if (record.milestones) {
      snake.milestones_json = typeof record.milestones === 'string' ? record.milestones : JSON.stringify(record.milestones);
    }
    delete snake.milestones;
    if (!snake.project_code && snake.code) snake.project_code = snake.code;
    if (!snake.code && snake.project_code) snake.code = snake.project_code;
    if (!snake.name && snake.title) snake.name = snake.title;
    if (!snake.title && snake.name) snake.title = snake.name;
    if (!snake.target_date && snake.deadline) snake.target_date = snake.deadline;
  }
  if (table === 'products') {
    if (snake.selling_price === undefined && snake.sale_price !== undefined) snake.selling_price = Number(snake.sale_price) || 0;
    if (snake.sale_price === undefined && snake.selling_price !== undefined) snake.sale_price = Number(snake.selling_price) || 0;
    if (snake.cost_price !== undefined) snake.cost_price = Number(snake.cost_price) || 0;
    if (snake.profit_margin !== undefined) snake.profit_margin = Number(snake.profit_margin) || 0;
    if (snake.stock_qty === undefined && snake.stock !== undefined) snake.stock_qty = parseInt(snake.stock, 10) || 0;
    if (snake.stock === undefined && snake.stock_qty !== undefined) snake.stock = parseInt(snake.stock_qty, 10) || 0;
    if (snake.min_stock_alert === undefined && snake.min_stock !== undefined) snake.min_stock_alert = parseInt(snake.min_stock, 10) || 2;
    if (snake.min_stock === undefined && snake.min_stock_alert !== undefined) snake.min_stock = parseInt(snake.min_stock_alert, 10) || 2;
    if (record.imageUrl) snake.image_url = record.imageUrl;
    else if (record.image) snake.image_url = record.image;
    if (snake.has_sn !== undefined) {
      snake.has_sn = (snake.has_sn === 1 || snake.has_sn === true || snake.has_sn === '1') ? 1 : 0;
    }
    // Delete non-existent Supabase schema columns
    delete snake.image;
    delete snake.initial_stock;
    delete snake.updated_at;
  }
  if (table === 'project_tasks' || table === 'tasks') {
    if (!snake.due_date && snake.deadline) snake.due_date = snake.deadline;
  }
  if (table === 'it_jobs' || table === 'itJobs') {
    if (!snake.code && snake.job_code) snake.code = snake.job_code;
    if (!snake.description && snake.issue_description) snake.description = snake.issue_description;
  }
  if (table === 'transactions') {
    if (!snake.ref_doc_id && snake.ref_doc) snake.ref_doc_id = snake.ref_doc;
  }
  if (table === 'activity_logs' || table === 'activityLogs') {
    if (record.user) {
      snake['user'] = record.user;
      snake.user_name = record.user;
    }
  }
  if (table === 'it_job_categories' || table === 'itJobCategories') {
    if (record.key) {
      snake['key'] = record.key;
      snake.category_key = record.key;
    }
  }
  if (table === 'project_categories' || table === 'projectCategories') {
    if (!snake.color) snake.color = 'sky';
    if (!snake.code && snake.name) {
      snake.code = snake.name.substring(0, 4).toUpperCase();
    }
  }
  if (table === 'product_serials' || table === 'productSerials') {
    if (snake.sold_date) {
      if (typeof snake.sold_date === 'string' && snake.sold_date.length === 10) {
        snake.sold_date = new Date(snake.sold_date).toISOString();
      }
    }
  }
  if (table === 'client_systems' || table === 'clientSystems') {
    if (!snake.customer_id) snake.customer_id = record.customerId || 'cust_walk_in';
    if (!snake.customer_name) snake.customer_name = record.customerName || record.designedBy || 'ລູກຄ້າ';
    if (!snake.system_name) snake.system_name = record.systemName || record.name || 'ລະບົບ';
    if (!snake.domain_url && record.url) snake.domain_url = record.url;
    if (!snake.launch_date && record.date) snake.launch_date = record.date;
    if (snake.price === undefined && record.price !== undefined) snake.price = record.price;
  }

  // Strip internal/temporary properties for all tables so they never trigger 42703 on remote
  delete snake._is_local_draft;
  delete snake.is_local_draft;
  delete snake._local_modified_at;
  delete snake.local_modified_at;
  delete snake._image_modified_at;
  delete snake.image_modified_at;

  return snake;
}

function normalizeClientRecord(clientKey, raw) {
  if (!raw || typeof raw !== 'object') return raw;
  const item = objectToCamel(raw);

  if (clientKey === 'documents') {
    if (!item.docType && item.type) item.docType = item.type;
    if (!item.type && item.docType) item.type = item.docType;
    if (item.grandTotal === undefined && item.totalAmount !== undefined) item.grandTotal = item.totalAmount;
    if (item.totalAmount === undefined && item.grandTotal !== undefined) item.totalAmount = item.grandTotal;
    if (item.subtotal === undefined && item.grandTotal !== undefined) item.subtotal = item.grandTotal;
    if (item.discount === undefined && item.discountAmount !== undefined) item.discount = item.discountAmount;
    if (item.customerId === undefined && item.customer_id !== undefined) item.customerId = item.customer_id;
    if (!item.customerId) item.customerId = 'cust_walk_in';
    if (item.customerName === 'undefined' || !item.customerName) item.customerName = 'ລູກຄ້າທົ່ວໄປ';
    if (item.itemsJson && (!item.items || !item.items.length)) {
      try { item.items = JSON.parse(item.itemsJson); } catch (e) {}
    }
    if (!Array.isArray(item.items)) item.items = [];
    // Ensure date is always populated (prevent disappearing under month filter)
    if (!item.date && item.docDate) item.date = item.docDate;
    if (!item.date && item.createdAt) item.date = String(item.createdAt).substring(0, 10);
    if (!item.date && item.created_at) item.date = String(item.created_at).substring(0, 10);
    if (!item.date) item.date = new Date().toISOString().substring(0, 10);
    if (!item.docDate) item.docDate = item.date;
    if (!item.status) item.status = 'paid';
  }
  if (clientKey === 'products') {
    if (item.salePrice === undefined && item.sellingPrice !== undefined) item.salePrice = item.sellingPrice;
    if (item.sellingPrice === undefined && item.salePrice !== undefined) item.sellingPrice = item.salePrice;
    if (item.minStock === undefined && item.minStockAlert !== undefined) item.minStock = item.minStockAlert;
    if (item.minStockAlert === undefined && item.minStock !== undefined) item.minStockAlert = item.minStock;
    if (item.stock === undefined && item.stockQty !== undefined) item.stock = item.stockQty;
    if (item.stockQty === undefined && item.stock !== undefined) item.stockQty = item.stock;
    if (item.imageUrl === undefined && item.image_url !== undefined) item.imageUrl = item.image_url;
    if (item.imageUrl === undefined && item.image !== undefined) item.imageUrl = item.image;
    delete item.image;
    if (isDefaultPlaceholderImage(item.imageUrl)) {
      item.imageUrl = '';
    }
    if (item.hasSn !== undefined) {
      item.hasSn = (item.hasSn === 1 || item.hasSn === true || item.hasSn === '1') ? 1 : 0;
    } else {
      item.hasSn = 1;
    }
    if (item.profitMargin === undefined && item.costPrice > 0 && item.salePrice > 0) {
      item.profitMargin = parseFloat((((item.salePrice - item.costPrice) / item.costPrice) * 100).toFixed(2));
    }
  }
  if (clientKey === 'purchaseOrders') {
    if (item.itemsJson && (!item.items || !item.items.length)) {
      try { item.items = JSON.parse(item.itemsJson); } catch (e) {}
    }
    if (!Array.isArray(item.items)) item.items = [];
    if (!item.orderDate && item.date) item.orderDate = item.date;
    if (!item.orderDate && item.createdAt) item.orderDate = String(item.createdAt).substring(0, 10);
  }
  if (clientKey === 'projects') {
    if (!item.code && item.projectCode) item.code = item.projectCode;
    if (!item.projectCode && item.code) item.projectCode = item.code;
    if (!item.title && item.name) item.title = item.name;
    if (!item.deadline && item.targetDate) item.deadline = item.targetDate;
    if (item.milestonesJson && (!item.milestones || !item.milestones.length)) {
      try { item.milestones = JSON.parse(item.milestonesJson); } catch (e) {}
    }
    if (!Array.isArray(item.milestones)) item.milestones = [];
  }
  if (clientKey === 'itJobs') {
    if (!item.jobCode && item.code) item.jobCode = item.code;
    if (!item.issueDescription && item.description) item.issueDescription = item.description;
  }
  if (clientKey === 'tasks') {
    if (!item.deadline && item.dueDate) item.deadline = item.dueDate;
  }
  if (clientKey === 'transactions') {
    if (!item.refDoc && item.refDocId) item.refDoc = item.refDocId;
    if (!item.refDoc && item.ref_doc) item.refDoc = item.ref_doc;
    if (!item.date && item.txDate) item.date = item.txDate;
    if (!item.date && item.createdAt) item.date = String(item.createdAt).substring(0, 10);
    if (!item.date && item.created_at) item.date = String(item.created_at).substring(0, 10);
    if (!item.date) item.date = new Date().toISOString().substring(0, 10);
  }
  if (clientKey === 'activityLogs') {
    if (!item.user && item.userName) item.user = item.userName;
    if (!item.user && item['user']) item.user = item['user'];
  }
  if (clientKey === 'itJobCategories') {
    if (!item.key && item.categoryKey) item.key = item.categoryKey;
    if (!item.key && item['key']) item.key = item['key'];
  }
  if (clientKey === 'employees') {
    if (!item.password && item.passwordHash) item.password = item.passwordHash;
    if (!item.passwordHash && item.password) item.passwordHash = item.password;
    if (!item.role) item.role = 'technician';
    if (!item.status) item.status = 'active';
    if (item.username) item.username = String(item.username).trim().toLowerCase();
    if (item.roleName === undefined && item.role_name !== undefined) item.roleName = item.role_name;
    if (item.joinedDate === undefined && item.joined_date !== undefined) item.joinedDate = item.joined_date;
    if (!item.joinedDate) item.joinedDate = new Date().toISOString().split('T')[0];
    if (item.salary !== undefined) item.salary = parseFloat(item.salary) || 0;
  }
  if (clientKey === 'productSerials') {
    if (item.status === 'sold') {
      if (!item.notes || item.notes === 'ນຳເຂົ້າສາງ') {
        item.notes = 'ຂາຍສິນຄ້າອອກ';
      }
    }
  }
  if (clientKey === 'clientSystems') {
    let meta = {};
    if (item.techStack || item.tech_stack) {
      try { meta = JSON.parse(item.techStack || item.tech_stack); } catch(e) {}
    }
    if (item.customerId === 'SYSTEM_TEMPLATE' || (item.id && item.id.startsWith('devsys_'))) {
      item.name = item.name || item.systemName || item.system_name || '';
      item.url = item.url || item.domainUrl || item.domain_url || '';
      item.codingStyle = meta.codingStyle || item.codingStyle || item.tech_stack || '';
      item.database = meta.database || item.database || '';
      item.designedBy = meta.designedBy || item.designedBy || '';
      item.developedBy = meta.developedBy || item.developedBy || item.customerName || item.customer_name || 'NETD IT';
      item.notes = item.notes || '';
    } else {
      item.customerName = item.customerName || item.customer_name || 'ລູກຄ້າ';
      item.phone = meta.phone || item.phone || '';
      item.address = meta.address || item.address || '';
      item.date = item.date || item.launchDate || item.launch_date || new Date().toISOString().split('T')[0];
      item.systemId = meta.systemId || item.systemId || '';
      item.systemName = item.systemName || item.system_name || '';
      item.price = Number(item.price || 0);
      item.transactionId = meta.transactionId || item.transactionId || '';
      item.notes = item.notes || '';
    }
  }
  return item;
}

function formatDocumentItemTitle(name, model, sn, isQuotation = false) {
  let cleanName = (name || '').replace(/\s*\(?(?:SN|S\/N|Serial|sn_)[:\s-]*[^)]*\)?/gi, '').trim();
  let cleanModel = (model || '').trim();
  if (cleanModel && cleanName.toLowerCase().endsWith(cleanModel.toLowerCase())) {
    cleanName = cleanName.substring(0, cleanName.length - cleanModel.length).replace(/[\s-]+$/, '').trim();
  }
  let title = cleanName || 'ສິນຄ້າ';
  if (cleanModel && !title.toLowerCase().includes(cleanModel.toLowerCase())) {
    title += ` - ${cleanModel}`;
  }
  if (!isQuotation && sn && String(sn).trim()) {
    title += ` - S/N(${String(sn).trim()})`;
  }
  return title;
}
if (typeof window !== 'undefined') {
  window.formatDocumentItemTitle = formatDocumentItemTitle;
}

function sortByNewest(list) {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    if (!a && !b) return 0;
    if (!a) return 1;
    if (!b) return -1;

    // 1. Primary sort key: Date descending (newest date first, e.g. '2026-11-12' > '2026-11-11')
    const dateA = a.date || a.orderDate || a.receivedDate || a.startDate || a.soldDate || a.createdAt || a.created_at || '';
    const dateB = b.date || b.orderDate || b.receivedDate || b.startDate || b.soldDate || b.createdAt || b.created_at || '';
    if (dateA && dateB && dateA !== dateB) {
      const cmp = String(dateB).localeCompare(String(dateA));
      if (cmp !== 0) return cmp;
    } else if (dateA && !dateB) {
      return -1;
    } else if (!dateA && dateB) {
      return 1;
    }

    // 2. Secondary sort key: numeric timestamp embedded in ID (e.g. doc_1794468848432 or 1794468848432)
    const matchA = String(a.id || '').match(/\d{10,14}/);
    const matchB = String(b.id || '').match(/\d{10,14}/);
    if (matchA && matchB && matchA[0] !== matchB[0]) {
      const numA = Number(matchA[0]);
      const numB = Number(matchB[0]);
      if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
        return numB - numA;
      }
    }

    // 3. Tertiary sort key: Document number, PO number, Job code, Code, SKU, or ID in descending natural sort
    const idA = String(a.docNumber || a.poNumber || a.jobCode || a.code || a.sku || a.id || '');
    const idB = String(b.docNumber || b.poNumber || b.jobCode || b.code || b.sku || b.id || '');
    return idB.localeCompare(idA, undefined, { numeric: true });
  });
}

function hasTableDataChanged(prevList, nextList) {
  if (!Array.isArray(prevList) || !Array.isArray(nextList)) return true;
  if (prevList.length !== nextList.length) return true;
  for (let i = 0; i < prevList.length; i++) {
    const a = prevList[i];
    const b = nextList[i];
    if (!a || !b) return true;
    if (a.id !== b.id) return true;
    if (a.status !== b.status) return true;
    const valA = Number(a.grandTotal !== undefined ? a.grandTotal : (a.amount !== undefined ? a.amount : (a.salePrice !== undefined ? a.salePrice : (a.totalAmount !== undefined ? a.totalAmount : 0))));
    const valB = Number(b.grandTotal !== undefined ? b.grandTotal : (b.amount !== undefined ? b.amount : (b.salePrice !== undefined ? b.salePrice : (b.totalAmount !== undefined ? b.totalAmount : 0))));
    if (valA !== valB) return true;
    if ((a.date || a.orderDate || '') !== (b.date || b.orderDate || '')) return true;
    if ((a.customerName || a.supplierName || a.name || '') !== (b.customerName || b.supplierName || b.name || '')) return true;
    if ((a.stock !== undefined ? a.stock : -1) !== (b.stock !== undefined ? b.stock : -1)) return true;
    if ((a.profit !== undefined ? a.profit : -1) !== (b.profit !== undefined ? b.profit : -1)) return true;
    if ((a.costPrice !== undefined ? a.costPrice : -1) !== (b.costPrice !== undefined ? b.costPrice : -1)) return true;
    if ((a.imageUrl || '') !== (b.imageUrl || '')) return true;
  }
  return false;
}

function safeMergeRecords(currentLocalList, remoteList, deletedSet, clientKey) {
  const remoteMap = new Map();
  const remoteDocMap = new Map();
  const remotePoMap = new Map();
  const mergedList = [];
  const unsyncedLocals = [];

  (remoteList || []).forEach(rem => {
    if (rem && rem.id) {
      if (ALL_MOCK_IDS.has(rem.id)) return;
      remoteMap.set(rem.id, { ...rem });
      if (rem.docNumber) remoteDocMap.set(rem.docNumber, rem.id);
      if (rem.poNumber) remotePoMap.set(rem.poNumber, rem.id);
    }
  });

  const matchedRemoteIds = new Set();
  if (Array.isArray(currentLocalList)) {
    currentLocalList.forEach(loc => {
      if (!loc || !loc.id) return;
      if (ALL_MOCK_IDS.has(loc.id)) return;
      if (deletedSet && (deletedSet.has(loc.id) || (loc.docNumber && deletedSet.has(loc.docNumber)) || (loc.poNumber && deletedSet.has(loc.poNumber)))) return;

      // Special protect for primary founder/admin account
      if (loc.id === 'emp_00' && !remoteMap.has('emp_00')) {
        mergedList.push(loc);
        return;
      }

      let matchedRemId = null;
      if (remoteMap.has(loc.id)) {
        matchedRemId = loc.id;
      } else if (loc.docNumber && remoteDocMap.has(loc.docNumber)) {
        matchedRemId = remoteDocMap.get(loc.docNumber);
      } else if (loc.poNumber && remotePoMap.has(loc.poNumber)) {
        matchedRemId = remotePoMap.get(loc.poNumber);
      }

      if (matchedRemId && remoteMap.has(matchedRemId)) {
        const rem = remoteMap.get(matchedRemId);
        matchedRemoteIds.add(matchedRemId);
        // Smart merge: take remote updates but preserve critical local data if remote is empty/missing
        const merged = { ...loc, ...rem };

        // 1. Local modification protection (within 2 minutes) - NEVER let remote revert recent user edits
        const isRecentlyModified = loc._localModifiedAt && (Date.now() - loc._localModifiedAt < 120000);
        if (isRecentlyModified) {
          if (loc.costPrice !== undefined) merged.costPrice = loc.costPrice;
          if (loc.salePrice !== undefined) merged.salePrice = loc.salePrice;
          if (loc.sellingPrice !== undefined) merged.sellingPrice = loc.sellingPrice;
          if (loc.profitMargin !== undefined) merged.profitMargin = loc.profitMargin;
          if (loc.name) merged.name = loc.name;
          if (loc.model !== undefined) merged.model = loc.model;
          if (loc.unit) merged.unit = loc.unit;
          if (loc.minStock !== undefined) merged.minStock = loc.minStock;
          if (loc.categoryId) merged.categoryId = loc.categoryId;
          if (loc.brandId !== undefined) merged.brandId = loc.brandId;
          if (loc.supplierId !== undefined) merged.supplierId = loc.supplierId;
          if (loc.supplierName !== undefined) merged.supplierName = loc.supplierName;
          merged._localModifiedAt = loc._localModifiedAt;
        } else {
          // General price preservation: If remote has 0/missing but local has positive price, keep local
          if ((rem.costPrice === undefined || rem.costPrice === null || rem.costPrice === 0) && loc.costPrice) merged.costPrice = loc.costPrice;
          if ((rem.salePrice === undefined || rem.salePrice === null || rem.salePrice === 0) && loc.salePrice) merged.salePrice = loc.salePrice;
          if ((rem.profitMargin === undefined || rem.profitMargin === null) && loc.profitMargin !== undefined) merged.profitMargin = loc.profitMargin;
        }

        // Serial status protection: if locally sold, do NOT revert to in_stock
        if (loc.status === 'sold' && rem.status === 'in_stock') {
          merged.status = 'sold';
          if (loc.invoiceId) merged.invoiceId = loc.invoiceId;
          if (loc.soldDate) merged.soldDate = loc.soldDate;
        }
        if ((!rem.items || !rem.items.length) && (loc.items && loc.items.length)) merged.items = loc.items;
        if ((!rem.milestones || !rem.milestones.length) && (loc.milestones && loc.milestones.length)) merged.milestones = loc.milestones;
        if (!rem.date && loc.date) merged.date = loc.date;
        if (!rem.docDate && loc.docDate) merged.docDate = loc.docDate;
        if (!rem.customerName && loc.customerName) merged.customerName = loc.customerName;
        if (!rem.description && loc.description) merged.description = loc.description;
        if (!rem.sn && loc.sn) merged.sn = loc.sn;
        if (!rem.serialNumber && loc.serialNumber) merged.serialNumber = loc.serialNumber;
        if ((rem.profit === undefined || rem.profit === null || rem.profit === 0) && loc.profit) merged.profit = loc.profit;
        if (loc.stock !== undefined && (rem.stock === undefined || rem.stock === null)) merged.stock = loc.stock;
        if (loc.stockQty !== undefined && (rem.stockQty === undefined || rem.stockQty === null)) merged.stockQty = loc.stockQty;

        // Product image preservation: NEVER allow remote stale/empty image to overwrite local uploaded/browsed image
        const cachedImg = (typeof window !== 'undefined' && window.db && typeof window.db.getProductImageCache === 'function')
          ? window.db.getProductImageCache(loc.id)
          : null;
        const isImageRecentlyModified = loc._imageModifiedAt && (Date.now() - loc._imageModifiedAt < 120000);
        if (cachedImg && !isDefaultPlaceholderImage(cachedImg)) {
          merged.imageUrl = cachedImg;
        } else if (isImageRecentlyModified && loc.imageUrl && !isDefaultPlaceholderImage(loc.imageUrl)) {
          merged.imageUrl = loc.imageUrl;
        } else if (loc.imageUrl && !isDefaultPlaceholderImage(loc.imageUrl)) {
          if (!rem.imageUrl || isDefaultPlaceholderImage(rem.imageUrl)) {
            merged.imageUrl = loc.imageUrl;
          }
        }
        delete merged.image;

        // Employee credentials protection: preserve password and role if remote is null/empty
        if (!rem.password && loc.password) merged.password = loc.password;
        if (!rem.passwordHash && loc.passwordHash) merged.passwordHash = loc.passwordHash;
        if (!rem.username && loc.username) merged.username = loc.username;
        if (!rem.role && loc.role) merged.role = loc.role;
        mergedList.push(merged);
      } else {
        // Local record not found in remote:
        // NEVER auto-purge local user data! Keep the local record intact and queue it to sync to remote.
        mergedList.push(loc);
        unsyncedLocals.push(loc);
      }
    });
  }

  // Add any remote records that were not matched to existing local records
  for (const [id, rem] of remoteMap.entries()) {
    if (!matchedRemoteIds.has(id)) {
      mergedList.push(rem);
    }
  }

  const sortedList = sortByNewest(mergedList);
  sortedList.unsyncedLocals = unsyncedLocals;
  sortedList.hasUnsyncedLocal = unsyncedLocals.length > 0;
  return sortedList;
}

const SUPABASE_TABLES = {
  settings: 'settings',
  employees: 'employees',
  customers: 'customers',
  categories: 'categories',
  brands: 'brands',
  suppliers: 'suppliers',
  products: 'products',
  productSerials: 'product_serials',
  purchaseOrders: 'purchase_orders',
  documents: 'documents',
  projectCategories: 'project_categories',
  projects: 'projects',
  tasks: 'project_tasks',
  itJobCategories: 'it_job_categories',
  itJobs: 'it_jobs',
  transactions: 'transactions',
  clientSystems: 'client_systems',
  activityLogs: 'activity_logs'
};

const SUPABASE_REVERSE_TABLES = {
  settings: 'settings',
  employees: 'employees',
  customers: 'customers',
  categories: 'categories',
  brands: 'brands',
  suppliers: 'suppliers',
  products: 'products',
  product_serials: 'productSerials',
  purchase_orders: 'purchaseOrders',
  documents: 'documents',
  project_categories: 'projectCategories',
  projects: 'projects',
  project_tasks: 'tasks',
  it_job_categories: 'itJobCategories',
  it_jobs: 'itJobs',
  transactions: 'transactions',
  client_systems: 'clientSystems',
  activity_logs: 'activityLogs'
};

// ----------------------------------------------------------------------------
// DATABASE MANAGER CLASS
// ----------------------------------------------------------------------------
class DatabaseManager {
  constructor() {
    this.sortByNewest = sortByNewest;
    this.data = this.loadLocal();
    this.connectionStatus = 'offline';
    this.listeners = [];
    this._dirtyQueue = new Map();
    this._emptyImgCheckedIds = new Set();
    this._quotaRestrictedUntil = 0;

    // Auto-clean any accidentally purged records from netd_deleted_ids
    try {
      const deletedIds = this.getDeletedIds();
      const filtered = deletedIds.filter(id => {
        if (!id) return false;
        if (ALL_MOCK_IDS.has(id)) return false;
        if (id.startsWith('pcat_') || id.startsWith('itcat_')) return false;
        if (this.data) {
          if (Array.isArray(this.data.documents) && this.data.documents.some(d => d.id === id || d.docNumber === id)) return false;
          if (Array.isArray(this.data.purchaseOrders) && this.data.purchaseOrders.some(p => p.id === id || p.poNumber === id)) return false;
          if (Array.isArray(this.data.products) && this.data.products.some(p => p.id === id || p.sku === id)) return false;
        }
        return true;
      });
      if (filtered.length !== deletedIds.length) {
        localStorage.setItem('netd_deleted_ids', JSON.stringify(filtered));
      }
    } catch (e) {}

    // Restore & warm product images in persistent image cache so pulls don't re-download Base64
    if (this.data && Array.isArray(this.data.products)) {
      this.data.products.forEach(p => {
        if (p && p.id) {
          const cached = this.getProductImageCache(p.id);
          if (cached && (!p.imageUrl || isDefaultPlaceholderImage(p.imageUrl))) {
            p.imageUrl = cached;
            p.image = cached;
          } else if (p.imageUrl && !isDefaultPlaceholderImage(p.imageUrl) && !cached) {
            this.setProductImageCache(p.id, p.imageUrl);
          }
        }
      });
    }

    this.reconcileStockAndSerials();
    this.initRealtimeListeners();

    // Auto-bootstrap cloud credentials if opening on a fresh device / browser
    if (typeof window !== 'undefined') {
      setTimeout(async () => {
        await this.bootstrapCloudConfig();
        const sb = this.getSupabaseClient();
        if (sb) {
          this.setupSupabaseRealtime();
          this.pullFromSupabaseQuietly();
        }
      }, 100);
    }
  }

  reconcileStockAndSerials() {
    if (!this.data) return;
    const products = Array.isArray(this.data.products) ? this.data.products : [];
    const serials = Array.isArray(this.data.productSerials) ? this.data.productSerials : [];
    const docs = Array.isArray(this.data.documents) ? this.data.documents : [];

    // 1. Gather all serials that have been invoiced, delivered, or sold in POS
    const soldSnMap = new Map(); // sn lowercase -> docNumber
    docs.forEach(d => {
      if (d && d.status !== 'cancelled' && Array.isArray(d.items)) {
        d.items.forEach(it => {
          const rawSn = it.sn || it.serialNumber || '';
          if (rawSn) {
            String(rawSn).split(/[,;\n]+/).map(s => s.trim()).filter(Boolean).forEach(sn => {
              soldSnMap.set(sn.toLowerCase(), d.docNumber || d.id);
            });
          }
        });
      }
    });

    // 2. Mark matching serials as 'sold' if not already
    let serialsChanged = false;
    serials.forEach(s => {
      if (!s) return;
      const snKey = (s.serialNumber || '').trim().toLowerCase();
      if (snKey && soldSnMap.has(snKey) && s.status !== 'sold') {
        s.status = 'sold';
        s.invoiceId = s.invoiceId || soldSnMap.get(snKey);
        s.soldDate = s.soldDate || new Date().toISOString();
        serialsChanged = true;
      }
      if (s.status === 'sold') {
        if (!s.notes || s.notes === 'ນຳເຂົ້າສາງ') {
          s.notes = 'ຂາຍສິນຄ້າອອກ';
          serialsChanged = true;
        }
        if ((!s.soldDate || s.soldDate.includes('T00:00:00') || s.soldDate.length === 10) && s.invoiceId) {
          const doc = docs.find(d => d && (d.docNumber === s.invoiceId || d.id === s.invoiceId));
          if (doc) {
            const docTime = (doc.createdAt && !doc.createdAt.includes('T00:00:00')) ? doc.createdAt : null;
            if (docTime) {
              s.soldDate = docTime;
              serialsChanged = true;
            } else if (doc.id && doc.id.startsWith('doc_')) {
              const ts = parseInt(doc.id.replace('doc_', ''), 10);
              if (!isNaN(ts) && ts > 1000000000000) {
                s.soldDate = new Date(ts).toISOString();
                serialsChanged = true;
              }
            }
          }
        }
      }
    });

    // 3. Keep each product's stock count strictly synchronized with actual inventory
    products.forEach(p => {
      if (!p) return;
      const isSn = (p.hasSn === 1 || p.hasSn === true || p.hasSn === '1');
      if (isSn) {
        const inStockCount = serials.filter(s => s && s.productId === p.id && s.status === 'in_stock').length;
        p.stock = inStockCount;
        p.stockQty = inStockCount;
      } else {
        const current = p.stock !== undefined ? p.stock : (p.stockQty !== undefined ? p.stockQty : 0);
        const cleanStock = Math.max(0, Number(current) || 0);
        p.stock = cleanStock;
        p.stockQty = cleanStock;
      }

      // Keep cost, profit margin, and sale price synchronized and consistent
      const cost = Number(p.costPrice) || 0;
      const sale = Number(p.salePrice) || 0;
      const margin = Number(p.profitMargin) || 0;
      if (cost > 0 && sale <= 0 && margin > 0) {
        p.salePrice = Math.round(cost * (1 + margin / 100));
        serialsChanged = true;
      } else if (cost > 0 && sale > 0 && (!p.profitMargin || p.profitMargin === 0)) {
        p.profitMargin = parseFloat((((sale - cost) / cost) * 100).toFixed(2));
        serialsChanged = true;
      }
    });

    // 4. Ensure all paid invoices and POS sales have profit calculated on their income transaction
    const txs = Array.isArray(this.data.transactions) ? this.data.transactions : [];
    docs.forEach(d => {
      if (d && d.status === 'paid' && (d.docType === 'invoice' || d.docType === 'pos')) {
        const t = txs.find(tx => tx.refDoc === d.docNumber || tx.refDoc === d.id);
        if (t) {
          if (t.profit === undefined || t.profit === null || Number(t.profit) <= 0) {
            t.profit = this.calculateDocumentProfit(d);
            serialsChanged = true;
          }
        } else {
          // If paid bill has no transaction, automatically create one so it contributes to income & net profit
          const profit = this.calculateDocumentProfit(d);
          this.data.transactions.unshift({
            id: 'tx_' + Date.now() + Math.random().toString(36).substr(2, 4),
            type: 'income',
            category: d.docType === 'pos' ? 'pos_sale' : 'product_sale',
            amount: Number(d.grandTotal || d.totalAmount || 0),
            profit: profit,
            date: d.date || (d.createdAt ? String(d.createdAt).substring(0, 10) : new Date().toISOString().split('T')[0]),
            refDoc: d.docNumber,
            description: d.docType === 'pos' ? `ບິນຂາຍໜ້າຮ້ານ POS: ${d.docNumber}` : `ຮັບເງິນຕາມໃບເກັບເງິນ ${d.docNumber} (${d.customerName || 'ລູກຄ້າທົ່ວໄປ'})`,
            paymentMethod: d.paymentMethod || 'ເງິນສົດ (Cash)',
            recordedBy: d.createdBy || 'System'
          });
          serialsChanged = true;
        }
      }
    });

    // 5. Keep Developed Systems and System Customers synchronized with clientSystems
    const deletedSet = new Set(this.getDeletedIds());
    this.data.developedSystems = (this.data.developedSystems || []).filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));
    this.data.systemCustomers = (this.data.systemCustomers || []).filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));

    if (Array.isArray(this.data.clientSystems)) {
      this.data.clientSystems = this.data.clientSystems.filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));
      const activeDevSys = [];
      const activeSysCust = [];

      this.data.clientSystems.forEach(s => {
        if (!s || !s.id || ALL_MOCK_IDS.has(s.id) || deletedSet.has(s.id)) return;
        if (s.customerId === 'SYSTEM_TEMPLATE' || (s.id && s.id.startsWith('devsys_'))) {
          activeDevSys.push(s);
        } else {
          activeSysCust.push(s);
        }
      });

      this.data.developedSystems = sortByNewest(activeDevSys);
      this.data.systemCustomers = sortByNewest(activeSysCust);
    }

    if (serialsChanged) {
      this.saveLocal();
    }
  }

  async bootstrapCloudConfig() {
    if (typeof window === 'undefined') return;
    const existingKey = (this.data && this.data.settings && this.data.settings.supabaseAnonKey) ||
                        (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_supabase_key') : '');
    
    const workerUrl = (this.data && this.data.settings && this.data.settings.d1WorkerUrl) ||
                      (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_worker_url') : '') ||
                      'https://netd-manage-webapp.netditsolutions.workers.dev';

    // If this device ALREADY has a valid Supabase key, auto-sync it to Cloudflare D1 so all other devices and friends can pull it!
    if (existingKey && existingKey.trim().length > 20) {
      try {
        const sbUrl = this.data.settings.supabaseUrl || (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_supabase_url') : '') || 'https://qohxvisrdckmhegewpsx.supabase.co';
        fetch(`${workerUrl.replace(/\/+$/, '')}/api/config`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            supabaseUrl: sbUrl,
            supabaseAnonKey: existingKey.trim()
          })
        }).catch(() => {});
      } catch (e) {}
      return;
    }

    // If this device DOES NOT have the key (e.g. opened from phone, other computer, or friends far away):
    try {
      this.updateStatusDot('loading');
      let res = null;

      // 1. Try local /api/config if served by Worker or Pages
      try {
        const r = await fetch('/api/config', { cache: 'no-store' });
        if (r.ok) {
          const ct = r.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            res = await r.json();
          }
        }
      } catch (e) {}

      // 2. Fallback to Cloudflare Worker D1 endpoint directly
      if (!res || !res.supabaseAnonKey) {
        try {
          const r2 = await fetch(`${workerUrl.replace(/\/+$/, '')}/api/config`, { cache: 'no-store' });
          if (r2.ok) {
            const ct2 = r2.headers.get('content-type') || '';
            if (ct2.includes('application/json') || !ct2.includes('html')) {
              res = await r2.json();
            }
          }
        } catch (e2) {}
      }

      if (res && res.supabaseAnonKey && res.supabaseAnonKey.trim().length > 20) {
        console.log('✅ Auto-bootstrapped Supabase configuration from cloud database!');
        const cleanUrl = this.cleanSupabaseUrl(res.supabaseUrl || 'https://qohxvisrdckmhegewpsx.supabase.co');
        this.data.settings.supabaseUrl = cleanUrl;
        this.data.settings.supabaseAnonKey = res.supabaseAnonKey.trim();
        if (res.d1WorkerUrl) this.data.settings.d1WorkerUrl = res.d1WorkerUrl;
        if (res.shopName) this.data.settings.shopName = res.shopName;

        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('netd_supabase_url', cleanUrl);
          localStorage.setItem('netd_supabase_key', res.supabaseAnonKey.trim());
          if (res.d1WorkerUrl) localStorage.setItem('netd_worker_url', res.d1WorkerUrl);
        }
        this.saveLocal();
        await this.initSupabase(cleanUrl, res.supabaseAnonKey.trim());
        if (window.App && typeof window.App.updateLiveHeader === 'function') {
          window.App.updateLiveHeader();
          if (typeof window.App.scheduleRenderCurrentView === 'function') {
            window.App.scheduleRenderCurrentView(150);
          } else {
            window.App.renderCurrentView();
          }
        }
      }
    } catch (err) {
      console.warn('Bootstrap cloud config check completed:', err.message);
    }
  }

  initRealtimeListeners() {
    if (typeof window !== 'undefined') {
      try {
        if ('BroadcastChannel' in window) {
          this.broadcastChannel = new BroadcastChannel('netd_realtime_sync_channel');
          this.broadcastChannel.onmessage = (event) => {
            if (event.data && event.data.type === 'DB_UPDATED') {
              this.reloadLocalDataSilently();
            }
          };
        }
      } catch (e) {
        console.warn('BroadcastChannel not available:', e);
      }

      window.addEventListener('storage', (e) => {
        if (e.key === DB_STORAGE_KEY && e.newValue) {
          this.reloadLocalDataSilently();
        }
      });
    }
  }

  reloadLocalDataSilently() {
    if (this._reloadSilentTimer) clearTimeout(this._reloadSilentTimer);
    this._reloadSilentTimer = setTimeout(() => {
      try {
        const stored = localStorage.getItem(DB_STORAGE_KEY);
        if (stored) {
          this.data = JSON.parse(stored);
          this.listeners.forEach(fn => fn(this.data));
        }
      } catch (e) {}
    }, 100);
  }

  notifyFromRealtime() {
    if (this._realtimeNotifyTimer) clearTimeout(this._realtimeNotifyTimer);
    this._realtimeNotifyTimer = setTimeout(() => {
      this.saveLocal();
      this.listeners.forEach(fn => fn(this.data));
    }, 150);
  }

  getProductImageCache(productId) {
    if (!productId) return null;
    if (this._imgCache && this._imgCache[productId]) {
      return this._imgCache[productId];
    }
    if (typeof localStorage === 'undefined') return null;
    try {
      const stored = localStorage.getItem('netd_img_' + productId);
      if (stored) {
        if (!this._imgCache) this._imgCache = {};
        this._imgCache[productId] = stored;
        return stored;
      }
    } catch (e) {}
    return null;
  }

  setProductImageCache(productId, dataUrl) {
    if (!productId || !dataUrl) return;
    if (!this._imgCache) this._imgCache = {};
    this._imgCache[productId] = dataUrl;
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem('netd_img_' + productId, dataUrl);
    } catch (e) {
      console.warn('Image cache storage notice:', e);
    }
  }

  getDeletedIds() {
    try {
      const stored = localStorage.getItem('netd_deleted_ids');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  markAsDeleted(id) {
    if (!id) return;
    try {
      const ids = this.getDeletedIds();
      if (!ids.includes(id)) {
        ids.push(id);
        if (ids.length > 500) ids.shift();
        localStorage.setItem('netd_deleted_ids', JSON.stringify(ids));
      }
    } catch (e) {}
  }

  unmarkDeleted(id) {
    if (!id) return;
    try {
      const ids = this.getDeletedIds().filter(i => i !== id);
      localStorage.setItem('netd_deleted_ids', JSON.stringify(ids));
    } catch (e) {}
  }

  loadLocal() {
    try {
      const stored = localStorage.getItem(DB_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const deletedSet = new Set(this.getDeletedIds());

        if (parsed.employees && Array.isArray(parsed.employees)) {
          const adminEmp = parsed.employees.find(e => e.username && e.username.toLowerCase() === 'admin');
          if (adminEmp && (adminEmp.password === 'admin123' || adminEmp.password === '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9')) {
            adminEmp.password = 'p@ss4admin';
            delete adminEmp.passwordHash;
          }
          parsed.employees = parsed.employees.filter(e => e && e.id && !ALL_MOCK_IDS.has(e.id) && !deletedSet.has(e.id));
        }

        if (parsed.customers && Array.isArray(parsed.customers)) {
          parsed.customers = parsed.customers.filter(c => c && c.id && !ALL_MOCK_IDS.has(c.id) && !deletedSet.has(c.id));
        }

        if (parsed.suppliers && Array.isArray(parsed.suppliers)) {
          parsed.suppliers = parsed.suppliers.filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));
        }

        if (parsed.products && Array.isArray(parsed.products)) {
          parsed.products.forEach(p => {
            if (p && p.id && !ALL_MOCK_IDS.has(p.id)) {
              if (deletedSet.has(p.id)) { deletedSet.delete(p.id); this.unmarkDeleted(p.id); }
              if (p.sku && deletedSet.has(p.sku)) { deletedSet.delete(p.sku); this.unmarkDeleted(p.sku); }
            }
          });
          parsed.products = parsed.products.filter(p => p && p.id && !ALL_MOCK_IDS.has(p.id));
        }

        if (parsed.productSerials && Array.isArray(parsed.productSerials)) {
          parsed.productSerials = parsed.productSerials.filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));
        }

        if (parsed.projects && Array.isArray(parsed.projects)) {
          parsed.projects = parsed.projects.filter(p => p && p.id && !ALL_MOCK_IDS.has(p.id) && !deletedSet.has(p.id));
        }

        if (parsed.tasks && Array.isArray(parsed.tasks)) {
          parsed.tasks = parsed.tasks.filter(t => t && t.id && !ALL_MOCK_IDS.has(t.id) && !deletedSet.has(t.id));
        }

        if (parsed.itJobs && Array.isArray(parsed.itJobs)) {
          parsed.itJobs = parsed.itJobs.filter(j => j && j.id && !ALL_MOCK_IDS.has(j.id) && !deletedSet.has(j.id));
        }

        // Migrate PO documents to ensure docType is 'po'
        if (parsed.documents && Array.isArray(parsed.documents)) {
          parsed.documents.forEach(d => {
            if (d.docNumber && d.docNumber.startsWith('PO-') && d.docType !== 'po') {
              d.docType = 'po';
            }
            if (d && d.id && !ALL_MOCK_IDS.has(d.id)) {
              if (deletedSet.has(d.id)) { deletedSet.delete(d.id); this.unmarkDeleted(d.id); }
              if (d.docNumber && deletedSet.has(d.docNumber)) { deletedSet.delete(d.docNumber); this.unmarkDeleted(d.docNumber); }
            }
          });
          parsed.documents = parsed.documents.filter(d => d && d.id && !ALL_MOCK_IDS.has(d.id));
        }

        if (parsed.transactions && Array.isArray(parsed.transactions)) {
          parsed.transactions = parsed.transactions.filter(t => t && t.id && !ALL_MOCK_IDS.has(t.id) && !deletedSet.has(t.id));
        }

        if (parsed.brands && Array.isArray(parsed.brands)) {
          const brandCatMap = {
            'CCTV & Security': 'ລະບົບກ້ອງວົງຈອນປິດ (CCTV & Security)',
            'Network & Wireless': 'ອຸປະກອນເຄືອຂ່າຍ (Network & WiFi)',
            'Enterprise Network': 'ອຸປະກອນເຄືອຂ່າຍ (Network & WiFi)',
            'Routers & Switches': 'ອຸປະກອນເຄືອຂ່າຍ (Network & WiFi)',
            'Server & PC': 'ເຄື່ອງຄອມພິວເຕີ ແລະ ເຊີເວີ (Computers & Servers)',
            'POS Systems': 'ລະບົບຂາຍໜ້າຮ້ານ (POS & Peripherals)'
          };
          parsed.brands.forEach(b => {
            if (b && brandCatMap[b.category]) {
              b.category = brandCatMap[b.category];
            }
          });
        }

        if (parsed.purchaseOrders && Array.isArray(parsed.purchaseOrders)) {
          parsed.purchaseOrders.forEach(p => {
            if (p && p.id && !ALL_MOCK_IDS.has(p.id)) {
              if (deletedSet.has(p.id)) { deletedSet.delete(p.id); this.unmarkDeleted(p.id); }
              if (p.poNumber && deletedSet.has(p.poNumber)) { deletedSet.delete(p.poNumber); this.unmarkDeleted(p.poNumber); }
            }
          });
          parsed.purchaseOrders = parsed.purchaseOrders.filter(p => p && p.id && !ALL_MOCK_IDS.has(p.id));
        }

        if (parsed.clientSystems && Array.isArray(parsed.clientSystems)) {
          parsed.clientSystems = parsed.clientSystems.filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));
        }

        if (parsed.developedSystems && Array.isArray(parsed.developedSystems)) {
          parsed.developedSystems = parsed.developedSystems.filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));
        }

        if (parsed.systemCustomers && Array.isArray(parsed.systemCustomers)) {
          parsed.systemCustomers = parsed.systemCustomers.filter(s => s && s.id && !ALL_MOCK_IDS.has(s.id) && !deletedSet.has(s.id));
        }

        // Guarantee at least emp_00 is present
        if (!parsed.employees || !parsed.employees.length) {
          parsed.employees = [DEFAULT_DATABASE.employees[0]];
        }

        return {
          ...DEFAULT_DATABASE,
          ...parsed,
          employees: parsed.employees || [DEFAULT_DATABASE.employees[0]],
          customers: Array.isArray(parsed.customers) ? parsed.customers : [],
          suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : [],
          categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : DEFAULT_DATABASE.categories,
          brands: Array.isArray(parsed.brands) && parsed.brands.length ? parsed.brands : DEFAULT_DATABASE.brands,
          projectCategories: Array.isArray(parsed.projectCategories) && parsed.projectCategories.length ? parsed.projectCategories : (DEFAULT_DATABASE.projectCategories || []),
          itJobCategories: Array.isArray(parsed.itJobCategories) && parsed.itJobCategories.length ? parsed.itJobCategories : (DEFAULT_DATABASE.itJobCategories || []),
          products: Array.isArray(parsed.products) ? parsed.products : [],
          productSerials: Array.isArray(parsed.productSerials) ? parsed.productSerials : [],
          purchaseOrders: Array.isArray(parsed.purchaseOrders) ? parsed.purchaseOrders : [],
          documents: Array.isArray(parsed.documents) ? parsed.documents : [],
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          itJobs: Array.isArray(parsed.itJobs) ? parsed.itJobs : [],
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
          clientSystems: Array.isArray(parsed.clientSystems) ? parsed.clientSystems : [],
          developedSystems: Array.isArray(parsed.developedSystems) ? parsed.developedSystems : [],
          systemCustomers: Array.isArray(parsed.systemCustomers) ? parsed.systemCustomers : [],
          settings: { 
            ...DEFAULT_DATABASE.settings, 
            ...(parsed.settings || {}),
            supabaseUrl: (parsed.settings && parsed.settings.supabaseUrl || (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_supabase_url') : '') || DEFAULT_DATABASE.settings.supabaseUrl || '').trim(),
            supabaseAnonKey: (parsed.settings && parsed.settings.supabaseAnonKey && parsed.settings.supabaseAnonKey.trim().length > 20
              ? parsed.settings.supabaseAnonKey.trim()
              : ((typeof localStorage !== 'undefined' && localStorage.getItem('netd_supabase_key') && localStorage.getItem('netd_supabase_key').trim().length > 20)
                ? localStorage.getItem('netd_supabase_key').trim()
                : DEFAULT_DATABASE.settings.supabaseAnonKey)),
            d1WorkerUrl: (parsed.settings && parsed.settings.d1WorkerUrl && !parsed.settings.d1WorkerUrl.includes('netd-manage-web.netditsolutions.workers.dev') && !parsed.settings.d1WorkerUrl.includes('vercel.app')) 
              ? parsed.settings.d1WorkerUrl.trim() 
              : 'https://netd-manage-webapp.netditsolutions.workers.dev'
          }
        };
      }
    } catch (e) {
      console.error('Failed to parse local database:', e);
    }
    this.saveLocal(DEFAULT_DATABASE);
    return JSON.parse(JSON.stringify(DEFAULT_DATABASE));
  }

  saveLocal(data) {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(data || this.data));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  notify(skipCloudSync = false, fromRemote = false) {
    this.saveLocal();
    this.listeners.forEach(fn => fn(this.data));
    if (!fromRemote && this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ type: 'DB_UPDATED', timestamp: Date.now() });
      } catch (e) {}
    }
    // IMPORTANT EGRESS FIX: Do NOT re-upload all 18 tables on every notify()!
    // Individual CRUD methods already sync their exact modified row via syncRecordToRemote().
    // Only schedule retry if there are pending failed/offline rows in _dirtyQueue.
    if (!skipCloudSync && this._dirtyQueue && this._dirtyQueue.size > 0) {
      this.scheduleCloudSync();
    }
  }

  scheduleCloudSync() {
    if (this._syncTimer) clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(async () => {
      if (navigator.onLine && !this._isSyncing) {
        this._isSyncing = true;
        try {
          await this.flushDirtyQueue();
        } catch (e) {
          console.warn('Auto cloud sync notice:', e.message);
        } finally {
          this._isSyncing = false;
        }
      }
    }, 2000);
  }

  async flushDirtyQueue() {
    if (!navigator.onLine || !this._dirtyQueue || this._dirtyQueue.size === 0) {
      return { synced: 0 };
    }
    if (this._quotaRestrictedUntil && Date.now() < this._quotaRestrictedUntil) {
      return { synced: 0, quotaRestricted: true };
    }
    const entries = Array.from(this._dirtyQueue.entries());
    let synced = 0;
    for (const [key, item] of entries) {
      const res = await this.syncRecordToRemote(item.table, item.record);
      if (res && res.success) {
        this._dirtyQueue.delete(key);
        synced++;
      } else if (res && res.reason === 'quota_restricted') {
        break;
      }
    }
    return { synced };
  }

  isQuotaRestrictedError(error) {
    if (!error) return false;
    const code = String(error.code || error.status || '');
    const msg = String(error.message || error.details || error.hint || '').toLowerCase();
    return code === '402' || msg.includes('402') || msg.includes('services restricted') || msg.includes('used up its quota');
  }

  async syncRecordToRemote(table, record) {
    if (!record || !record.id) return { success: false, reason: 'invalid_record' };
    if (ALL_MOCK_IDS.has(record.id)) return { success: false, reason: 'mock_record_ignored' };
    const deletedSet = new Set(this.getDeletedIds());
    if (deletedSet.has(record.id) || (record.docNumber && deletedSet.has(record.docNumber)) || (record.poNumber && deletedSet.has(record.poNumber))) {
      if (this._dirtyQueue) this._dirtyQueue.delete(`${table}:${record.id}`);
      return { success: false, reason: 'deleted_record_ignored' };
    }

    if (!navigator.onLine) {
      if (this._dirtyQueue) this._dirtyQueue.set(`${table}:${record.id}`, { table, record });
      return { success: false, reason: 'offline' };
    }

    if (this._quotaRestrictedUntil && Date.now() < this._quotaRestrictedUntil) {
      if (this._dirtyQueue) this._dirtyQueue.set(`${table}:${record.id}`, { table, record });
      return { success: false, reason: 'quota_restricted' };
    }

    // 1. Supabase direct single-row sync (Primary)
    const sb = this.getSupabaseClient();
    if (sb) {
      const dbTable = SUPABASE_TABLES[table] || table;
      const isDraft = !!record._isLocalDraft;
      const isImgModified = !!record._imageModifiedAt;
      const cleanRecord = { ...record };
      delete cleanRecord._isLocalDraft;
      const snakeRow = toSnakeForRemote(dbTable, cleanRecord);
      try {
        let currentSnake = { ...snakeRow };

        // EGRESS OPTIMIZATION: When updating an existing product's stock/price without modifying its image,
        // update only scalar columns so 50-300KB Base64 image_url is neither uploaded nor re-broadcast on Realtime WAL!
        if (dbTable === 'products' && !isDraft && !isImgModified) {
          const metaOnly = { ...currentSnake };
          delete metaOnly.image_url;
          const { data: updRows, error: updErr } = await sb.from('products').update(metaOnly).eq('id', record.id).select('id');
          if (this.isQuotaRestrictedError(updErr)) {
            this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
            this.updateStatusDot('offline');
            if (this._dirtyQueue) this._dirtyQueue.set(`${table}:${record.id}`, { table, record });
            return { success: false, reason: 'quota_restricted', error: updErr.message };
          }
          if (!updErr && Array.isArray(updRows) && updRows.length > 0) {
            delete record._isLocalDraft;
            if (this._dirtyQueue) this._dirtyQueue.delete(`${table}:${record.id}`);
            return { success: true, mode: 'supabase_meta_update' };
          }
        }

        let { data, error } = await sb.from(dbTable).upsert(currentSnake, { onConflict: 'id' });

        if (this.isQuotaRestrictedError(error)) {
          this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
          this.updateStatusDot('offline');
          if (this._dirtyQueue) this._dirtyQueue.set(`${table}:${record.id}`, { table, record });
          return { success: false, reason: 'quota_restricted', error: error.message };
        }

        // Auto-recover from schema column discrepancies (42703) on Supabase
        let retryCount = 0;
        while (error && (error.code === '42703' || (error.message && (error.message.includes('column') || error.message.includes('schema cache')))) && retryCount < 4) {
          retryCount++;
          let missingCol = null;
          const colMatch = error.message.match(/Could not find the '([^']+)' column/i) 
                        || error.message.match(/column "([^"]+)" of relation/i)
                        || error.message.match(/column '([^']+)'/i);
          if (colMatch && colMatch[1]) {
            missingCol = colMatch[1];
          } else if (currentSnake.image_url) {
            missingCol = 'image_url';
          }
          if (missingCol && currentSnake[missingCol] !== undefined) {
            console.warn(`Supabase table ${dbTable} missing column '${missingCol}'. Retrying without it...`);
            delete currentSnake[missingCol];
            const retryRes = await sb.from(dbTable).upsert(currentSnake, { onConflict: 'id' });
            error = retryRes.error;
          } else {
            break;
          }
        }

        if (error) {
          console.warn(`Supabase upsert error for ${dbTable}:`, error);
          if (this._dirtyQueue) this._dirtyQueue.set(`${table}:${record.id}`, { table, record });
          return { success: false, error: error.message };
        }
        delete record._isLocalDraft;
        if (dbTable === 'products') {
          delete record._imageModifiedAt;
          if (record.imageUrl && !isDefaultPlaceholderImage(record.imageUrl)) {
            this.setProductImageCache(record.id, record.imageUrl);
          }
        }
        if (this._dirtyQueue) this._dirtyQueue.delete(`${table}:${record.id}`);
        return { success: true, mode: 'supabase' };
      } catch (err) {
        console.warn(`Supabase upsert exception for ${dbTable}:`, err);
        if (this._dirtyQueue) this._dirtyQueue.set(`${table}:${record.id}`, { table, record });
        return { success: false, error: err.message };
      }
    }

    // 2. Cloudflare D1 direct upsert
    const workerUrl = this.getWorkerUrl();
    if (workerUrl) {
      const dbTable = SUPABASE_TABLES[table] || table;
      try {
        const syncRes = await fetch(`${workerUrl.replace(/\/+$/, '')}/api/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ table: dbTable, rows: [record] })
        });
        if (!syncRes.ok) {
          const errData = await syncRes.json().catch(() => ({}));
          console.warn(`Cloudflare D1 sync failed for ${dbTable} (HTTP ${syncRes.status}):`, errData.error || syncRes.statusText);
          return { success: false, status: syncRes.status, error: errData.error || syncRes.statusText };
        }
        return { success: true, mode: 'cloudflare_d1' };
      } catch (e) {
        console.warn(`Cloudflare D1 sync error for ${dbTable}:`, e);
        return { success: false, error: e.message };
      }
    }
    return { success: false, reason: 'no_worker_url' };
  }

  async deleteFromRemote(table, id) {
    if (!id) return;
    this.markAsDeleted(id);
    if (!navigator.onLine) return;

    // 1. Supabase direct delete
    const sb = this.getSupabaseClient();
    if (sb) {
      const dbTable = SUPABASE_TABLES[table] || table;
      try {
        await sb.from(dbTable).delete().eq('id', id);
        return;
      } catch (err) {
        console.warn('Supabase delete error:', err);
      }
    }

    // 2. Cloudflare D1 fallback
    const workerUrl = this.getWorkerUrl();
    if (workerUrl) {
      try {
        await fetch(`${workerUrl.replace(/\/+$/, '')}/api/delete/${table}/${encodeURIComponent(id)}`, {
          method: 'POST'
        });
      } catch (e) {}
    }
  }

  // --------------------------------------------------------------------------
  // SUPABASE CLIENT & REALTIME INTEGRATION
  // --------------------------------------------------------------------------
  cleanSupabaseUrl(url) {
    if (!url) return '';
    let u = String(url).trim();
    u = u.split('?')[0].split('#')[0];
    u = u.replace(/\/+$/, '');
    u = u.replace(/\/rest\/v\d+.*$/i, '');
    u = u.replace(/\/rest.*$/i, '');
    u = u.replace(/\/api.*$/i, '');
    u = u.replace(/\/+$/, '');
    return u;
  }

  getSupabaseClient() {
    if (typeof window === 'undefined' || !window.supabase) return null;
    let url = (this.data && this.data.settings && this.data.settings.supabaseUrl || (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_supabase_url') : '') || (DEFAULT_DATABASE.settings && DEFAULT_DATABASE.settings.supabaseUrl) || 'https://qohxvisrdckmhegewpsx.supabase.co').trim();
    let key = (this.data && this.data.settings && this.data.settings.supabaseAnonKey || (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_supabase_key') : '') || (DEFAULT_DATABASE.settings && DEFAULT_DATABASE.settings.supabaseAnonKey) || '').trim();
    if (!key || key.length < 20) {
      key = DEFAULT_DATABASE.settings.supabaseAnonKey;
    }
    const cleanUrl = this.cleanSupabaseUrl(url);
    if (!cleanUrl || !key) return null;

    if (this.data && this.data.settings && this.data.settings.supabaseUrl !== cleanUrl) {
      this.data.settings.supabaseUrl = cleanUrl;
      if (typeof localStorage !== 'undefined') localStorage.setItem('netd_supabase_url', cleanUrl);
    }

    if (this.supabase && this._cachedSbUrl === cleanUrl && this._cachedSbKey === key) {
      return this.supabase;
    }

    try {
      this.supabase = window.supabase.createClient(cleanUrl, key);
      this._cachedSbUrl = cleanUrl;
      this._cachedSbKey = key;
      return this.supabase;
    } catch (e) {
      console.warn('Failed to initialize Supabase client:', e);
      return null;
    }
  }

  async initSupabase(url = null, anonKey = null) {
    this.supabase = null;
    this._cachedSbUrl = null;
    this._cachedSbKey = null;
    if (url) {
      url = this.cleanSupabaseUrl(url);
      this.data.settings.supabaseUrl = url;
      if (typeof localStorage !== 'undefined') localStorage.setItem('netd_supabase_url', url);
    }
    if (anonKey) {
      this.data.settings.supabaseAnonKey = anonKey.trim();
      if (typeof localStorage !== 'undefined') localStorage.setItem('netd_supabase_key', anonKey.trim());
    }
    this.saveLocal();

    const sb = this.getSupabaseClient();
    if (!sb) {
      return { success: false, message: 'ຍັງບໍ່ທັນມີ Supabase URL ຫຼື Anon Key' };
    }

    try {
      this.updateStatusDot('loading');
      const { data, error } = await sb.from('settings').select('id').limit(1);
      if (error) throw error;

      this.connectionStatus = 'online';
      this.updateStatusDot('online');

      this.setupSupabaseRealtime();
      this.pullFromSupabaseQuietly();

      return {
        success: true,
        message: 'ເຊື່ອມຕໍ່ Supabase Cloud Database ສຳເລັດແລ້ວ! Realtime Active.'
      };
    } catch (err) {
      this.connectionStatus = 'offline';
      this.updateStatusDot('offline');
      return { success: false, error: err.message };
    }
  }

  setupSupabaseRealtime() {
    const sb = this.getSupabaseClient();
    if (!sb) return;

    try {
      if (this.realtimeChannel) {
        sb.removeChannel(this.realtimeChannel);
      }

      this.realtimeChannel = sb.channel('netd-realtime-sync')
        .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
          this.handleSupabaseRealtimeEvent(payload);
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            this.updateStatusDot('online');
          }
        });
    } catch (e) {
      console.warn('Failed to subscribe to Supabase realtime:', e);
    }
  }

  handleSupabaseRealtimeEvent(payload) {
    if (!payload || !payload.table) return;
    const table = payload.table;
    const clientKey = SUPABASE_REVERSE_TABLES[table];
    if (!clientKey) return;

    const eventType = payload.eventType; // 'INSERT', 'UPDATE', 'DELETE'
    const newRecord = payload.new ? normalizeClientRecord(clientKey, payload.new) : null;
    const oldRecord = payload.old ? normalizeClientRecord(clientKey, payload.old) : null;

    if (clientKey === 'settings') {
      if (newRecord) {
        this.data.settings = { ...this.data.settings, ...newRecord };
        this.notifyFromRealtime();
      }
      return;
    }

    if (!this.data[clientKey]) this.data[clientKey] = [];
    if (!Array.isArray(this.data[clientKey])) return;

    if (eventType === 'INSERT' && newRecord) {
      if (clientKey === 'products') {
        if (newRecord.imageUrl && !isDefaultPlaceholderImage(newRecord.imageUrl)) {
          this.setProductImageCache(newRecord.id, newRecord.imageUrl);
          if (this._emptyImgCheckedIds) this._emptyImgCheckedIds.delete(newRecord.id);
        } else {
          const cachedImg = this.getProductImageCache(newRecord.id);
          if (cachedImg && !isDefaultPlaceholderImage(cachedImg)) {
            newRecord.imageUrl = cachedImg;
          }
        }
        delete newRecord.image;
      }
      const idx = this.data[clientKey].findIndex(item => item.id === newRecord.id);
      if (idx === -1) {
        this.data[clientKey].push(newRecord);
      } else {
        const curLocal = this.data[clientKey][idx];
        const isRecent = curLocal && curLocal._localModifiedAt && (Date.now() - curLocal._localModifiedAt < 60000);
        const isImgRecent = curLocal && curLocal._imageModifiedAt && (Date.now() - curLocal._imageModifiedAt < 60000);
        if (clientKey === 'products') {
          if (!isImgRecent && newRecord.imageUrl && !isDefaultPlaceholderImage(newRecord.imageUrl)) {
            this.setProductImageCache(newRecord.id, newRecord.imageUrl);
          } else {
            const cachedImg = this.getProductImageCache(newRecord.id);
            const bestImg = (cachedImg && !isDefaultPlaceholderImage(cachedImg))
              ? cachedImg
              : ((curLocal.imageUrl && !isDefaultPlaceholderImage(curLocal.imageUrl)) ? curLocal.imageUrl : newRecord.imageUrl);
            if (bestImg) newRecord.imageUrl = bestImg;
          }
          delete newRecord.image;
          if (isRecent) {
            if (curLocal.costPrice !== undefined) newRecord.costPrice = curLocal.costPrice;
            if (curLocal.salePrice !== undefined) newRecord.salePrice = curLocal.salePrice;
            if (curLocal.sellingPrice !== undefined) newRecord.sellingPrice = curLocal.sellingPrice;
            if (curLocal.profitMargin !== undefined) newRecord.profitMargin = curLocal.profitMargin;
            newRecord._localModifiedAt = curLocal._localModifiedAt;
          }
        }
        this.data[clientKey][idx] = { ...this.data[clientKey][idx], ...newRecord };
      }
      this.data[clientKey] = sortByNewest(this.data[clientKey]);
      this.notifyFromRealtime();
    } else if (eventType === 'UPDATE' && newRecord) {
      const idx = this.data[clientKey].findIndex(item => item.id === newRecord.id);
      if (idx !== -1) {
        const curLocal = this.data[clientKey][idx];
        const isRecent = curLocal && curLocal._localModifiedAt && (Date.now() - curLocal._localModifiedAt < 60000);
        const isImgRecent = curLocal && curLocal._imageModifiedAt && (Date.now() - curLocal._imageModifiedAt < 60000);
        if (clientKey === 'products') {
          if (!isImgRecent && newRecord.imageUrl && !isDefaultPlaceholderImage(newRecord.imageUrl)) {
            this.setProductImageCache(newRecord.id, newRecord.imageUrl);
            if (this._emptyImgCheckedIds) this._emptyImgCheckedIds.delete(newRecord.id);
          } else {
            const cachedImg = this.getProductImageCache(newRecord.id);
            const bestImg = (cachedImg && !isDefaultPlaceholderImage(cachedImg))
              ? cachedImg
              : ((curLocal.imageUrl && !isDefaultPlaceholderImage(curLocal.imageUrl)) ? curLocal.imageUrl : newRecord.imageUrl);
            if (bestImg) newRecord.imageUrl = bestImg;
          }
          delete newRecord.image;
          if (isRecent) {
            if (curLocal.costPrice !== undefined) newRecord.costPrice = curLocal.costPrice;
            if (curLocal.salePrice !== undefined) newRecord.salePrice = curLocal.salePrice;
            if (curLocal.sellingPrice !== undefined) newRecord.sellingPrice = curLocal.sellingPrice;
            if (curLocal.profitMargin !== undefined) newRecord.profitMargin = curLocal.profitMargin;
            newRecord._localModifiedAt = curLocal._localModifiedAt;
          }
        }
        this.data[clientKey][idx] = { ...this.data[clientKey][idx], ...newRecord };
      } else {
        if (clientKey === 'products') {
          if (newRecord.imageUrl && !isDefaultPlaceholderImage(newRecord.imageUrl)) {
            this.setProductImageCache(newRecord.id, newRecord.imageUrl);
          } else {
            const cachedImg = this.getProductImageCache(newRecord.id);
            if (cachedImg && !isDefaultPlaceholderImage(cachedImg)) {
              newRecord.imageUrl = cachedImg;
            }
          }
          delete newRecord.image;
        }
        this.data[clientKey].push(newRecord);
      }
      this.data[clientKey] = sortByNewest(this.data[clientKey]);
      this.notifyFromRealtime();
    } else if (eventType === 'DELETE' && oldRecord && oldRecord.id) {
      this.markAsDeleted(oldRecord.id);
      this.data[clientKey] = this.data[clientKey].filter(item => item.id !== oldRecord.id);
      if (clientKey === 'clientSystems') {
        if (this.data.developedSystems) this.data.developedSystems = this.data.developedSystems.filter(s => s && s.id !== oldRecord.id);
        if (this.data.systemCustomers) this.data.systemCustomers = this.data.systemCustomers.filter(s => s && s.id !== oldRecord.id);
      }
      this.notifyFromRealtime();
    }
  }

  async purgeMockDataFromRemote() {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('netd_mock_purged_v1') === '1') {
      return;
    }
    const sb = this.getSupabaseClient();
    if (!sb || !navigator.onLine) return;
    try {
      const mockIds = Array.from(ALL_MOCK_IDS);
      const tables = [
        'employees', 'customers', 'suppliers', 'client_systems',
        'products', 'product_serials', 'purchase_orders', 'documents',
        'projects', 'project_tasks', 'it_jobs', 'transactions'
      ];
      for (const t of tables) {
        const { error } = await sb.from(t).delete().in('id', mockIds);
        if (this.isQuotaRestrictedError(error)) return;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('netd_mock_purged_v1', '1');
      }
    } catch (e) {
      console.warn('Purge mock data notice:', e);
    }
  }

  // Egress-safe table fetcher:
  // 1) Aborts immediately on HTTP 402 / quota restriction instead of spamming 17 requests
  // 2) Limits activity_logs to latest 100 rows
  // 3) Fetches products WITHOUT Base64 image_url, loading image_url ONLY for uncached product IDs
  async fetchTableEgressSafe(sb, clientKey, dbTable) {
    if (dbTable === 'activity_logs') {
      let { data, error } = await sb.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100);
      if (this.isQuotaRestrictedError(error)) {
        this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
        this.updateStatusDot('offline');
        throw new Error('SUPABASE_QUOTA_402');
      }
      if (error) {
        const retry = await sb.from('activity_logs').select('*').limit(100);
        data = retry.data;
        error = retry.error;
        if (this.isQuotaRestrictedError(error)) {
          this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
          this.updateStatusDot('offline');
          throw new Error('SUPABASE_QUOTA_402');
        }
      }
      return { data, error };
    }

    if (dbTable === 'products') {
      const PRODUCT_META_COLS = 'id,sku,name,model,sn_or_mac,category_id,brand_id,supplier_id,supplier_name,cost_price,profit_margin,sale_price,selling_price,min_stock,min_stock_alert,stock,stock_qty,unit,has_sn,description,created_at';
      let { data, error } = await sb.from('products').select(PRODUCT_META_COLS);
      if (this.isQuotaRestrictedError(error)) {
        this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
        this.updateStatusDot('offline');
        throw new Error('SUPABASE_QUOTA_402');
      }
      // Safe fallback if custom schema lacks one of the listed columns
      if (error) {
        const fallback = await sb.from('products').select('*');
        if (this.isQuotaRestrictedError(fallback.error)) {
          this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
          this.updateStatusDot('offline');
          throw new Error('SUPABASE_QUOTA_402');
        }
        if (Array.isArray(fallback.data)) {
          fallback.data.forEach(r => {
            if (r && r.id && r.image_url && !isDefaultPlaceholderImage(r.image_url)) {
              this.setProductImageCache(r.id, r.image_url);
            }
          });
        }
        return fallback;
      }

      if (Array.isArray(data)) {
        const locMap = new Map();
        (this.data.products || []).forEach(lp => {
          if (lp && lp.id) locMap.set(lp.id, lp);
        });

        const missingImgIds = [];
        data.forEach(r => {
          if (!r || !r.id) return;
          const cached = this.getProductImageCache(r.id);
          const loc = locMap.get(r.id);
          const locImg = loc && loc.imageUrl && !isDefaultPlaceholderImage(loc.imageUrl) ? loc.imageUrl : null;
          if (cached && !isDefaultPlaceholderImage(cached)) {
            r.image_url = cached;
          } else if (locImg) {
            r.image_url = locImg;
            this.setProductImageCache(r.id, locImg);
          } else if (!this._emptyImgCheckedIds || !this._emptyImgCheckedIds.has(r.id)) {
            missingImgIds.push(r.id);
          }
        });

        // Only download image_url for products not yet cached locally (e.g. brand-new device or newly added product)
        if (missingImgIds.length > 0) {
          const { data: imgRows, error: imgErr } = await sb.from('products').select('id,image_url').in('id', missingImgIds);
          if (!imgErr && Array.isArray(imgRows)) {
            const imgMap = new Map();
            imgRows.forEach(ir => {
              if (!ir || !ir.id) return;
              if (ir.image_url && !isDefaultPlaceholderImage(ir.image_url)) {
                this.setProductImageCache(ir.id, ir.image_url);
                imgMap.set(ir.id, ir.image_url);
              } else if (this._emptyImgCheckedIds) {
                this._emptyImgCheckedIds.add(ir.id);
              }
            });
            data.forEach(r => {
              if (r && r.id && imgMap.has(r.id)) {
                r.image_url = imgMap.get(r.id);
              }
            });
          }
        }
      }
      return { data, error: null };
    }

    const { data, error } = await sb.from(dbTable).select('*');
    if (this.isQuotaRestrictedError(error)) {
      this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
      this.updateStatusDot('offline');
      throw new Error('SUPABASE_QUOTA_402');
    }
    return { data, error };
  }

  async pushAllToSupabase() {
    const sb = this.getSupabaseClient();
    if (!sb) {
      return { success: false, message: 'ກະລຸນາຕັ້ງຄ່າ Supabase URL ແລະ Anon Key ກ່ອນ' };
    }

    try {
      this.updateStatusDot('loading');
      const deletedSet = new Set(this.getDeletedIds());
      let totalSynced = 0;

      for (const [clientKey, dbTable] of Object.entries(SUPABASE_TABLES)) {
        if (clientKey === 'settings') {
          const sRow = toSnakeForRemote('settings', this.data.settings || {});
          if (!sRow.id) sRow.id = 'setting_01';
          const { error: sErr } = await sb.from('settings').upsert(sRow, { onConflict: 'id' });
          if (this.isQuotaRestrictedError(sErr)) {
            this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
            this.updateStatusDot('offline');
            return { success: false, quotaRestricted: true, error: 'ໂຄຕ້າ Supabase Egress ເຕັມຊົ່ວຄາວ (HTTP 402) — ຂໍ້ມູນຖືກບັນທຶກໄວ້ໃນເຄື່ອງຢ່າງປອດໄພແລ້ວ' };
          }
          totalSynced++;
          continue;
        }

        const rawRows = this.data[clientKey] || [];
        if (!Array.isArray(rawRows) || rawRows.length === 0) continue;

        const rows = rawRows.filter(r => r && r.id && !ALL_MOCK_IDS.has(r.id) && !deletedSet.has(r.id) && !deletedSet.has(r.docNumber) && !deletedSet.has(r.poNumber));
        if (rows.length === 0) continue;

        const snakeRows = rows.map(r => toSnakeForRemote(dbTable, r));
        const chunkSize = 50;
        for (let i = 0; i < snakeRows.length; i += chunkSize) {
          const chunk = snakeRows.slice(i, i + chunkSize);
          const { error } = await sb.from(dbTable).upsert(chunk, { onConflict: 'id' });
          if (this.isQuotaRestrictedError(error)) {
            this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
            this.updateStatusDot('offline');
            return { success: false, quotaRestricted: true, error: 'ໂຄຕ້າ Supabase Egress ເຕັມຊົ່ວຄາວ (HTTP 402) — ຂໍ້ມູນຖືກບັນທຶກໄວ້ໃນເຄື່ອງຢ່າງປອດໄພແລ້ວ' };
          }
          if (error) {
            console.warn(`Upsert chunk error for ${dbTable}:`, error);
            for (const singleRow of chunk) {
              let rowToUpsert = { ...singleRow };
              let { error: singleErr } = await sb.from(dbTable).upsert(rowToUpsert, { onConflict: 'id' });
              let retryRow = 0;
              while (singleErr && (singleErr.code === '42703' || (singleErr.message && (singleErr.message.includes('column') || singleErr.message.includes('schema cache')))) && retryRow < 4) {
                retryRow++;
                let missingCol = null;
                const colMatch = singleErr.message.match(/Could not find the '([^']+)' column/i) 
                              || singleErr.message.match(/column "([^"]+)" of relation/i)
                              || singleErr.message.match(/column '([^']+)'/i);
                if (colMatch && colMatch[1]) {
                  missingCol = colMatch[1];
                } else if (rowToUpsert.image_url) {
                  missingCol = 'image_url';
                }
                if (missingCol && rowToUpsert[missingCol] !== undefined) {
                  delete rowToUpsert[missingCol];
                  const retry = await sb.from(dbTable).upsert(rowToUpsert, { onConflict: 'id' });
                  singleErr = retry.error;
                } else {
                  break;
                }
              }
              if (singleErr) {
                console.warn(`Upsert single row error for ${dbTable} (${rowToUpsert.id}):`, singleErr);
              }
            }
          }
        }
        totalSynced += rows.length;
      }

      this._quotaRestrictedUntil = 0;
      this.data.settings.lastSync = new Date().toISOString();
      this.saveLocal();
      this.updateStatusDot('online');
      return {
        success: true,
        message: 'ຊິ້ງຂໍ້ມູນທັງໝົດຂຶ້ນ Supabase ສຳເລັດແລ້ວ! (Realtime ເຮັດວຽກ)',
        totalSynced
      };
    } catch (err) {
      this.updateStatusDot('offline');
      return { success: false, error: err.message };
    }
  }

  async pullAllFromSupabase() {
    const sb = this.getSupabaseClient();
    if (!sb) {
      return { success: false, message: 'ກະລຸນາຕັ້ງຄ່າ Supabase URL ແລະ Anon Key ກ່ອນ' };
    }

    try {
      this.updateStatusDot('loading');
      await this.purgeMockDataFromRemote();
      const deletedSet = new Set(this.getDeletedIds());
      let anyUnsynced = false;

      for (const [clientKey, dbTable] of Object.entries(SUPABASE_TABLES)) {
        if (clientKey === 'settings') {
          const { data, error: sErr } = await sb.from('settings').select('*').limit(1);
          if (this.isQuotaRestrictedError(sErr)) {
            this._quotaRestrictedUntil = Date.now() + 10 * 60 * 1000;
            this.updateStatusDot('offline');
            return { success: false, quotaRestricted: true, error: 'ໂຄຕ້າ Supabase Egress ເຕັມຊົ່ວຄາວ (HTTP 402)' };
          }
          if (data && data.length > 0) {
            const cleanRemote = {};
            for (const [k, v] of Object.entries(objectToCamel(data[0]))) {
              if (v !== null && v !== undefined && v !== '') {
                cleanRemote[k] = v;
              }
            }
            this.data.settings = { ...this.data.settings, ...cleanRemote };
          }
          continue;
        }

        const { data, error } = await this.fetchTableEgressSafe(sb, clientKey, dbTable);
        if (!error && Array.isArray(data)) {
          const normalizedRemote = data
            .map(r => normalizeClientRecord(clientKey, r))
            .filter(item => {
              if (!item || !item.id || ALL_MOCK_IDS.has(item.id)) return false;
              if (deletedSet.has(item.id) || (item.docNumber && deletedSet.has(item.docNumber)) || (item.poNumber && deletedSet.has(item.poNumber))) {
                deletedSet.delete(item.id);
                if (item.docNumber) deletedSet.delete(item.docNumber);
                if (item.poNumber) deletedSet.delete(item.poNumber);
                this.unmarkDeleted(item.id);
                if (item.docNumber) this.unmarkDeleted(item.docNumber);
                if (item.poNumber) this.unmarkDeleted(item.poNumber);
              }
              return true;
            });

          const prevLocal = this.data[clientKey] || [];
          const merged = safeMergeRecords(prevLocal, normalizedRemote, deletedSet, clientKey);

          if (merged.hasUnsyncedLocal) {
            anyUnsynced = true;
            for (const loc of merged.unsyncedLocals) {
              await this.syncRecordToRemote(clientKey, loc).catch(() => {});
            }
          }

          this.data[clientKey] = merged;
        }
      }

      this._quotaRestrictedUntil = 0;
      if (typeof localStorage !== 'undefined') {
        const nowStr = String(Date.now());
        localStorage.setItem('netd_last_full_pull_ts', nowStr);
        localStorage.setItem('netd_last_static_pull_ts', nowStr);
      }
      this.reconcileStockAndSerials();
      this.saveLocal();
      this.notify(true, true);
      this.updateStatusDot('online');

      if (anyUnsynced && this._dirtyQueue && this._dirtyQueue.size > 0) {
        this.scheduleCloudSync();
      }

      return { success: true, message: 'ດຶງຂໍ້ມູນຫຼ້າສຸດຈາກ Supabase ສຳເລັດແລ້ວ' };
    } catch (err) {
      this.updateStatusDot('offline');
      if (err && err.message === 'SUPABASE_QUOTA_402') {
        return { success: false, quotaRestricted: true, error: 'ໂຄຕ້າ Supabase Egress ເຕັມຊົ່ວຄາວ (HTTP 402)' };
      }
      return { success: false, error: err.message };
    }
  }

  async pullFromSupabaseQuietly(options = {}) {
    const force = !!(options && options.force);
    if (!navigator.onLine) return { success: false, reason: 'offline' };
    if (!force && this._quotaRestrictedUntil && Date.now() < this._quotaRestrictedUntil) {
      return { success: false, quotaRestricted: true };
    }
    if (this._isPullingSupabase) return { success: true, skippedInFlight: true };

    const sb = this.getSupabaseClient();
    if (!sb) return { success: false, reason: 'no_client' };

    const PULL_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes cooldown for automatic background pulls
    const STATIC_CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes cache TTL for static category/brand/supplier lookup tables
    const STATIC_KEYS = new Set(['categories', 'brands', 'suppliers', 'projectCategories', 'itJobCategories']);

    if (!force && typeof localStorage !== 'undefined') {
      const lastPullTs = parseInt(localStorage.getItem('netd_last_full_pull_ts') || '0', 10);
      const hasLocalData = (Array.isArray(this.data.products) && this.data.products.length > 0)
        || (Array.isArray(this.data.documents) && this.data.documents.length > 0)
        || (Array.isArray(this.data.customers) && this.data.customers.length > 0);
      if (hasLocalData && lastPullTs > 0 && (Date.now() - lastPullTs < PULL_COOLDOWN_MS)) {
        await this.flushDirtyQueue().catch(() => {});
        this.updateStatusDot('online');
        return { success: true, skippedCooldown: true };
      }
    }

    this._isPullingSupabase = true;
    try {
      await this.flushDirtyQueue().catch(() => {});

      const deletedSet = new Set(this.getDeletedIds());
      let anyChanged = false;
      let anyUnsynced = false;
      const lastStaticTs = (typeof localStorage !== 'undefined') ? parseInt(localStorage.getItem('netd_last_static_pull_ts') || '0', 10) : 0;
      const canSkipStatic = !force && lastStaticTs > 0 && (Date.now() - lastStaticTs < STATIC_CACHE_TTL_MS);
      let refreshedStatic = false;

      for (const [clientKey, dbTable] of Object.entries(SUPABASE_TABLES)) {
        if (clientKey === 'settings') continue;

        if (canSkipStatic && STATIC_KEYS.has(clientKey) && Array.isArray(this.data[clientKey]) && this.data[clientKey].length > 0) {
          continue;
        }
        if (STATIC_KEYS.has(clientKey)) {
          refreshedStatic = true;
        }

        const { data, error } = await this.fetchTableEgressSafe(sb, clientKey, dbTable);
        if (!error && Array.isArray(data)) {
          const normalizedRemote = data
            .map(r => normalizeClientRecord(clientKey, r))
            .filter(item => {
              if (!item || !item.id || ALL_MOCK_IDS.has(item.id)) return false;
              if (deletedSet.has(item.id) || (item.docNumber && deletedSet.has(item.docNumber)) || (item.poNumber && deletedSet.has(item.poNumber))) {
                deletedSet.delete(item.id);
                if (item.docNumber) deletedSet.delete(item.docNumber);
                if (item.poNumber) deletedSet.delete(item.poNumber);
                this.unmarkDeleted(item.id);
                if (item.docNumber) this.unmarkDeleted(item.docNumber);
                if (item.poNumber) this.unmarkDeleted(item.poNumber);
              }
              return true;
            });

          const prevLocal = this.data[clientKey] || [];
          const merged = safeMergeRecords(prevLocal, normalizedRemote, deletedSet, clientKey);

          if (merged.hasUnsyncedLocal) {
            anyUnsynced = true;
            for (const loc of merged.unsyncedLocals) {
              await this.syncRecordToRemote(clientKey, loc).catch(() => {});
            }
          }

          if (hasTableDataChanged(prevLocal, merged)) {
            anyChanged = true;
          }

          this.data[clientKey] = merged;
        }
      }

      this._quotaRestrictedUntil = 0;
      if (typeof localStorage !== 'undefined') {
        const nowStr = String(Date.now());
        localStorage.setItem('netd_last_full_pull_ts', nowStr);
        if (force || refreshedStatic || !lastStaticTs) {
          localStorage.setItem('netd_last_static_pull_ts', nowStr);
        }
      }

      this.reconcileStockAndSerials();
      if (anyChanged) {
        this.saveLocal();
        this.notify(true, true);
      }
      this.updateStatusDot('online');

      if (anyUnsynced && this._dirtyQueue && this._dirtyQueue.size > 0) {
        this.scheduleCloudSync();
      }
      return { success: true, anyChanged };
    } catch (e) {
      if (e && e.message === 'SUPABASE_QUOTA_402') {
        return { success: false, quotaRestricted: true, error: 'ໂຄຕ້າ Supabase Egress ເຕັມຊົ່ວຄາວ (HTTP 402)' };
      }
      return { success: false, error: e ? e.message : 'sync_error' };
    } finally {
      this._isPullingSupabase = false;
    }
  }

  getWorkerUrl() {
    // 1. If user explicitly stored a worker URL in localStorage, prioritize it
    const stored = (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_worker_url') : '') || '';
    if (stored && !stored.includes('vercel.app')) {
      const cleanStored = stored.trim().replace(/\/+$/, '');
      if (this.data && this.data.settings) this.data.settings.d1WorkerUrl = cleanStored;
      return cleanStored;
    }

    // 2. If running directly on a Cloudflare Worker or Pages domain or custom domain (NOT localhost, 127.0.0.1, github.io, or vercel.app)
    if (typeof window !== 'undefined' && window.location && window.location.protocol.startsWith('http')) {
      const host = window.location.hostname;
      if (host !== 'localhost' && host !== '127.0.0.1' && !host.endsWith('github.io') && !host.endsWith('vercel.app')) {
        const originUrl = window.location.origin.replace(/\/+$/, '');
        if (this.data && this.data.settings) this.data.settings.d1WorkerUrl = originUrl;
        return originUrl;
      }
    }

    // 3. Check settings
    let url = (this.data && this.data.settings && this.data.settings.d1WorkerUrl || '').trim().replace(/\/+$/, '');
    if (url && !url.includes('netd-manage-web.netditsolutions.workers.dev') && !url.includes('vercel.app')) {
      return url;
    }

    return 'https://netd-manage-webapp.netditsolutions.workers.dev';
  }

  subscribe(fn) {
    this.listeners.push(fn);
  }

  // --------------------------------------------------------------------------
  // CONTINUOUS SKU GENERATOR (SKU Generator ອັດຕະໂນມັດແບບຕໍ່ເນື່ອງ)
  // --------------------------------------------------------------------------
  generateNextSku(categoryId = null) {
    const products = this.data.products || [];
    let prefix = 'IT';

    if (categoryId) {
      const cat = this.data.categories.find(c => c.id === categoryId);
      if (cat && cat.code) {
        prefix = cat.code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      }
    }

    // Filter products matching this prefix
    let maxNum = 0;
    const regex = new RegExp(`^${prefix}-(\\d+)`, 'i');

    products.forEach(p => {
      const match = (p.sku || '').match(regex);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });

    const nextNum = maxNum + 1;
    return `${prefix}-${nextNum.toString().padStart(4, '0')}`;
  }

  // --------------------------------------------------------------------------
  // DATABASE CONNECTION TEST & SYNC
  // --------------------------------------------------------------------------
  async testConnection(workerUrl = null) {
    // 1. If Supabase client exists, test Supabase!
    const sb = this.getSupabaseClient();
    if (sb) {
      this.connectionStatus = 'loading';
      this.updateStatusDot('loading');
      try {
        const startTime = performance.now();
        const { data, error } = await sb.from('settings').select('id').limit(1);
        if (error) {
          if (error.message && (error.message.includes('does not exist') || error.message.includes('relation') || error.code === '42P01')) {
            throw new Error('ເຊື່ອມຕໍ່ Supabase Project ສຳເລັດແລ້ວ ແຕ່ຍັງບໍ່ທັນສ້າງຕາຕະລາງໃນ Database (ຕາຕະລາງ settings ຍັງບໍ່ມີ), ກະລຸນາກົດປຸ່ມ "📋 ຄັດລອກ SQL Schema" ແລ້ວນຳໄປ Run ໃນ Supabase SQL Editor ກ່ອນ');
          }
          if (error.message && error.message.includes('Invalid path specified')) {
            throw new Error('Supabase URL ບໍ່ຖືກຕ້ອງ (ກະລຸນາຕັດ /rest/v1/ ອອກ, ໃຫ້ໃຊ້ສະເພາະ Project URL ເຊັ່ນ https://xxxx.supabase.co)');
          }
          throw error;
        }
        const latency = Math.round(performance.now() - startTime);
        this.connectionStatus = 'online';
        this.updateStatusDot('online');
        return {
          online: true,
          mode: 'supabase_realtime',
          message: 'Supabase Database ເຊື່ອມຕໍ່ສຳເລັດແລ້ວ! Realtime Active.',
          latency,
          sqlite_version: 'Supabase PostgreSQL Cloud Engine'
        };
      } catch (err) {
        this.connectionStatus = 'offline';
        this.updateStatusDot('offline');
        let errMsg = err.message || 'Error';
        if (errMsg.includes('Invalid path specified') || errMsg.includes('Invalid path')) {
          errMsg = 'Supabase URL ບໍ່ຖືກຕ້ອງ (ກະລຸນາຕັດ /rest/v1/ ອອກ, ໃຫ້ໃຊ້ສະເພາະ Project URL ເຊັ່ນ https://xxxx.supabase.co)';
        }
        return {
          online: false,
          error: errMsg,
          message: `ບໍ່ສາມາດເຊື່ອມຕໍ່ Supabase ໄດ້ (${errMsg})`
        };
      }
    }

    // 2. Fallback to Cloudflare Worker D1
    let targetUrl = (workerUrl || this.getWorkerUrl() || '').trim();
    this.connectionStatus = 'loading';
    this.updateStatusDot('loading');

    if (!targetUrl) {
      this.connectionStatus = 'offline';
      this.updateStatusDot('offline');
      return {
        online: false,
        mode: 'local_database',
        message: 'ຍັງບໍ່ທັນມີ Supabase URL ຫຼື Cloudflare Worker URL. ກະລຸນາຕັ້ງຄ່າໃນໜ້າຕັ້ງຄ່າລະບົບ (Settings).',
        latency: 0,
        sqlite_version: 'Local Browser Engine'
      };
    }

    try {
      const startTime = performance.now();
      const endpoint = targetUrl.replace(/\/+$/, '') + '/api/ping';
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(6000)
      });
      const latency = Math.round(performance.now() - startTime);

      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('URL ທີ່ປ້ອນແມ່ນ URL ຂອງໜ້າເວັບ (Frontend), ບໍ່ແມ່ນ Worker API.');
        }
        const result = await response.json();
        this.connectionStatus = 'online';
        this.updateStatusDot('online');
        return {
          online: true,
          mode: 'cloudflare_d1',
          message: 'Cloudflare D1 ເຊື່ອມຕໍ່ສຳເລັດແລ້ວ! ຖານຂໍ້ມູນພ້ອມໃຊ້ງານ.',
          latency,
          server_time: result.server_time,
          sqlite_version: result.sqlite_version || 'Cloudflare D1 SQLite Engine'
        };
      } else if (response.status === 404) {
        throw new Error(`Server returned HTTP 404 ທີ່ ${endpoint}.`);
      } else {
        throw new Error(`Server returned HTTP ${response.status}`);
      }
    } catch (err) {
      this.connectionStatus = 'offline';
      this.updateStatusDot('offline');
      return {
        online: false,
        error: err.message,
        message: `ບໍ່ສາມາດເຊື່ອມຕໍ່ຖານຂໍ້ມູນໄດ້ (${err.message})`
      };
    }
  }

  updateStatusDot(status) {
    const dot = document.getElementById('db-status-dot');
    const text = document.getElementById('db-status-text');
    const title = document.getElementById('db-sidebar-title');
    if (!dot) return;

    dot.className = `status-dot ${status}`;
    if (title) title.textContent = 'Supabase Cloud';
    if (text) {
      if (status === 'online') text.textContent = 'Supabase Online';
      else if (status === 'offline') text.textContent = 'Supabase Offline';
      else if (status === 'loading') text.textContent = 'ກຳລັງກວດສອບ...';
    }
  }

  // --------------------------------------------------------------------------
  // AUTHENTICATION
  // --------------------------------------------------------------------------
  getCurrentUser() {
    const userStr = sessionStorage.getItem('netd_current_user');
    if (userStr) {
      try { return JSON.parse(userStr); } catch (e) {}
    }
    return null;
  }

  async login(username, password) {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();
    if (!cleanUser || !cleanPass) {
      return { 
        success: false, 
        message: 'ກະລຸນາໃສ່ຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ!' 
      };
    }

    const hash = await this.hashPassword(cleanPass);
    let base64 = '';
    try { base64 = btoa(cleanPass); } catch (e) {}

    // Admin password fallback to prevent accidental lockout
    const isAdminFallback = (cleanUser === 'admin' || cleanUser === 'chanh') && [
      'p@ss4admin',
      'admin123',
      'admin',
      'pass4admin',
      '123456'
    ].includes(cleanPass);

    // 1. Search in local memory
    let emp = (this.data.employees || []).find(e => {
      if ((e.username || '').trim().toLowerCase() !== cleanUser) return false;
      if (isAdminFallback) return true;
      return (
        e.password === cleanPass ||
        e.password === hash ||
        (base64 && e.password === base64) ||
        (e.passwordHash && (e.passwordHash === hash || e.passwordHash === cleanPass || (base64 && e.passwordHash === base64)))
      );
    });

    // 2. If not found locally, query Supabase Cloud Database directly (Cloud lookup)
    if (!emp) {
      const sb = this.getSupabaseClient();
      if (sb && navigator.onLine) {
        try {
          const { data, error } = await sb
            .from('employees')
            .select('*')
            .ilike('username', cleanUser)
            .limit(1);

          if (!error && Array.isArray(data) && data.length > 0) {
            const remoteRaw = data[0];
            const remoteEmp = normalizeClientRecord('employees', remoteRaw);

            const isRemotePassMatch = (
              isAdminFallback ||
              remoteEmp.password === cleanPass ||
              remoteEmp.password === hash ||
              (base64 && remoteEmp.password === base64) ||
              (remoteEmp.passwordHash && (remoteEmp.passwordHash === hash || remoteEmp.passwordHash === cleanPass || (base64 && remoteEmp.passwordHash === base64)))
            );

            if (isRemotePassMatch) {
              emp = remoteEmp;
              // Add or update in local cache
              if (!Array.isArray(this.data.employees)) this.data.employees = [];
              const existingIdx = this.data.employees.findIndex(e => e.id === emp.id || (e.username || '').trim().toLowerCase() === cleanUser);
              if (existingIdx !== -1) {
                this.data.employees[existingIdx] = { ...this.data.employees[existingIdx], ...emp };
              } else {
                this.data.employees.push(emp);
              }
              this.saveLocal();
            }
          }
        } catch (sbErr) {
          console.warn('Supabase cloud login verification notice:', sbErr.message);
        }
      }
    }

    if (emp) {
      if (emp.status === 'resigned') {
        return { success: false, message: 'ບັນຊີນີ້ຖືກປິດການໃຊ້ງານແລ້ວ (ພະນັກງານລາອອກ)' };
      }
      // Update password hash automatically
      emp.passwordHash = hash;
      emp.password = emp.password || cleanPass;
      this.saveLocal();
      sessionStorage.setItem('netd_current_user', JSON.stringify(emp));
      this.logActivity(emp.name, 'ເຂົ້າສູ່ລະບົບ', 'ຄວາມປອດໄພ', `ເຂົ້າສູ່ລະບົບສຳເລັດ (${emp.roleName || emp.role})`);
      return { success: true, user: emp };
    }
    return { 
      success: false, 
      message: 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ!' 
    };
  }

  logout() {
    const user = this.getCurrentUser();
    if (user) {
      this.logActivity(user.name, 'ອອກຈາກລະບົບ', 'ຄວາມປອດໄພ', `ອອກຈາກລະບົບ`);
    }
    sessionStorage.removeItem('netd_current_user');
  }

  async changePassword(userId, oldPassword, newPassword) {
    const emp = this.data.employees.find(e => e.id === userId);
    if (!emp) return { success: false, message: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້ງານ' };

    const oldHash = await this.hashPassword(oldPassword);
    const isValid = (emp.password === oldPassword || emp.password === oldHash || emp.passwordHash === oldHash);
    if (!isValid) {
      return { success: false, message: 'ລະຫັດຜ່ານເດີມບໍ່ຖືກຕ້ອງ!' };
    }

    const newHash = await this.hashPassword(newPassword);
    emp.password = newHash;
    emp.passwordHash = newHash;
    this.saveLocal();
    await this.syncRecordToRemote('employees', emp);
    this.notify();
    this.logActivity(emp.name, 'ປ່ຽນລະຫັດຜ່ານ', 'ຄວາມປອດໄພ', 'ປ່ຽນລະຫັດຜ່ານສຳເລັດ');
    return { success: true, message: 'ປ່ຽນລະຫັດຜ່ານສຳເລັດຮຽບຮ້ອຍແລ້ວ!' };
  }

  logActivity(user, action, module, details) {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const logEntry = {
      id: 'act_' + Date.now() + '_' + Math.floor(Math.random() * 100),
      user: user || 'ລະບົບ',
      action,
      module,
      details,
      time: `ມື້ນີ້ ${timeStr}`
    };
    this.data.activityLogs.unshift(logEntry);
    if (this.data.activityLogs.length > 50) this.data.activityLogs = this.data.activityLogs.slice(0, 50);
    this.saveLocal();
    this.syncRecordToRemote('activity_logs', logEntry).catch(() => {});
  }

  // --------------------------------------------------------------------------
  // PRODUCTS & INVENTORY CRUD
  // --------------------------------------------------------------------------
  getCategories() {
    return this.data.categories;
  }

  addCategory(category) {
    category.id = category.id || ('cat_' + Date.now());
    this.unmarkDeleted(category.id);
    category._isLocalDraft = true;
    category._localModifiedAt = Date.now();
    this.data.categories.push(category);
    this.saveLocal();
    this.syncRecordToRemote('categories', category);
    this.notify();
    return category;
  }

  updateCategory(id, updated) {
    const idx = this.data.categories.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.unmarkDeleted(id);
      const oldCat = this.data.categories[idx];
      const oldName = oldCat.name;
      this.data.categories[idx] = { 
        ...oldCat, 
        ...updated,
        _localModifiedAt: Date.now()
      };
      
      // If category name was updated, update matching brands and products
      if (updated.name && updated.name !== oldName) {
        if (Array.isArray(this.data.brands)) {
          this.data.brands.forEach(b => {
            if (b.category === oldName || b.categoryId === id) {
              b.category = updated.name;
              b.categoryId = id;
              this.syncRecordToRemote('brands', b);
            }
          });
        }
      }

      this.saveLocal();
      this.syncRecordToRemote('categories', this.data.categories[idx]);
      this.notify();
    }
  }

  deleteCategory(id) {
    if (!id) return;
    this.markAsDeleted(id);
    const cat = this.data.categories.find(c => c.id === id);
    const catName = cat ? cat.name : null;
    this.data.categories = this.data.categories.filter(c => c.id !== id);

    // Gracefully clear categoryId or category from products and brands
    if (Array.isArray(this.data.products)) {
      this.data.products.forEach(p => {
        if (p.categoryId === id) {
          p.categoryId = '';
          this.syncRecordToRemote('products', p);
        }
      });
    }
    if (catName && Array.isArray(this.data.brands)) {
      this.data.brands.forEach(b => {
        if (b.categoryId === id || b.category === catName) {
          b.categoryId = '';
          this.syncRecordToRemote('brands', b);
        }
      });
    }

    this.deleteFromRemote('categories', id);
    this.saveLocal();
    this.notify();
  }

  getProducts() {
    return sortByNewest(this.data.products || []);
  }

  getProductById(id) {
    return this.data.products.find(p => p.id === id);
  }

  addProduct(product) {
    if (!product.id) {
      product.id = 'prod_' + Date.now();
    }
    this.unmarkDeleted(product.id);
    if (product.sku) this.unmarkDeleted(product.sku);
    product._isLocalDraft = true;
    const nowTs = Date.now();
    product._localModifiedAt = nowTs;
    if (product.imageUrl || product.image) {
      product._imageModifiedAt = nowTs;
      const imgVal = product.imageUrl || product.image;
      this.setProductImageCache(product.id, imgVal);
      product.imageUrl = imgVal;
    }
    delete product.image;

    // Calculate profit margin or sale price if not set
    if (product.costPrice > 0 && product.salePrice > 0 && !product.profitMargin) {
      product.profitMargin = parseFloat((((product.salePrice - product.costPrice) / product.costPrice) * 100).toFixed(2));
    } else if (product.costPrice > 0 && (!product.salePrice || product.salePrice <= 0) && product.profitMargin > 0) {
      product.salePrice = Math.round(product.costPrice * (1 + product.profitMargin / 100));
    }
    if (product.salePrice !== undefined) {
      product.sellingPrice = product.salePrice;
    }
    if (!Array.isArray(this.data.products)) this.data.products = [];
    this.data.products.push(product);
    this.saveLocal();
    this.syncRecordToRemote('products', product);

    // If new non-SN product has initial stock, automatically record as stock purchase expense
    const isSn = (product.hasSn === 1 || product.hasSn === true || product.hasSn === '1');
    const initStock = Number(product.stock !== undefined ? product.stock : (product.stockQty !== undefined ? product.stockQty : 0)) || 0;
    const cost = Number(product.costPrice) || 0;
    if (!isSn && initStock > 0 && cost > 0) {
      const now = new Date().toISOString().split('T')[0];
      this.addTransaction({
        type: 'expense',
        category: 'stock_purchase',
        amount: initStock * cost,
        date: now,
        refDoc: product.sku || product.id,
        description: `ນຳເຂົ້າສິນຄ້າໃໝ່ SKU: ${product.sku || '-'} (${product.name}) ຈຳນວນ ${initStock} ${product.unit || 'ໜ່ວຍ'} (ຕົ້ນທຶນ @${cost.toLocaleString()} ₭)`,
        paymentMethod: 'ເງິນສົດ (Cash)',
        recordedBy: (typeof window !== 'undefined' && window.App && window.App.currentUser) ? window.App.currentUser.name : 'Admin'
      });
    }

    this.notify();
    return product;
  }

  updateProduct(id, updated) {
    const idx = this.data.products.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.unmarkDeleted(id);
      const oldProd = this.data.products[idx];
      if (oldProd.sku) this.unmarkDeleted(oldProd.sku);
      if (updated.sku) this.unmarkDeleted(updated.sku);
      const isSn = (oldProd.hasSn === 1 || oldProd.hasSn === true || oldProd.hasSn === '1');
      const nowTs = Date.now();
      updated._localModifiedAt = nowTs;

      // If stock increased on a non-SN product, automatically record the added quantity as an expense
      if (!isSn && updated.stock !== undefined && updated.stock !== null) {
        const oldStock = Math.max(0, Number(oldProd.stock !== undefined ? oldProd.stock : (oldProd.stockQty !== undefined ? oldProd.stockQty : 0)) || 0);
        const newStock = Math.max(0, Number(updated.stock) || 0);
        const addedQty = newStock - oldStock;
        const cost = Number(updated.costPrice !== undefined ? updated.costPrice : oldProd.costPrice) || 0;

        if (addedQty > 0 && cost > 0) {
          const now = new Date().toISOString().split('T')[0];
          this.addTransaction({
            type: 'expense',
            category: 'stock_purchase',
            amount: addedQty * cost,
            date: now,
            refDoc: updated.sku || oldProd.sku,
            description: `ເພີ່ມສິນຄ້າເຂົ້າສາງ SKU: ${updated.sku || oldProd.sku} (${updated.name || oldProd.name}) ຈຳນວນ +${addedQty} ${updated.unit || oldProd.unit || 'ໜ່ວຍ'} (ຕົ້ນທຶນ @${cost.toLocaleString()} ₭)`,
            paymentMethod: 'ເງິນສົດ (Cash)',
            recordedBy: (typeof window !== 'undefined' && window.App && window.App.currentUser) ? window.App.currentUser.name : 'Admin'
          });
        }
      }

      if (updated.costPrice > 0 && updated.salePrice > 0 && (updated.profitMargin === undefined || updated.profitMargin === null || updated.profitMargin === 0)) {
        updated.profitMargin = parseFloat((((updated.salePrice - updated.costPrice) / updated.costPrice) * 100).toFixed(2));
      } else if (updated.costPrice > 0 && (!updated.salePrice || updated.salePrice <= 0) && updated.profitMargin > 0) {
        updated.salePrice = Math.round(updated.costPrice * (1 + updated.profitMargin / 100));
      }
      if (updated.salePrice !== undefined) {
        updated.sellingPrice = updated.salePrice;
      }
      if (updated.imageUrl || updated.image) {
        updated._imageModifiedAt = nowTs;
        const imgVal = updated.imageUrl || updated.image;
        this.setProductImageCache(id, imgVal);
        updated.imageUrl = imgVal;
      }
      delete updated.image;
      this.data.products[idx] = { ...this.data.products[idx], ...updated };
      delete this.data.products[idx].image;
      this.saveLocal();
      this.syncRecordToRemote('products', this.data.products[idx]);
      this.notify();
    }
  }

  increaseProductStock(productId, qty, unitCost = null, notes = '') {
    const prod = this.getProductById(productId);
    if (!prod || qty <= 0) return false;

    const now = new Date().toISOString().split('T')[0];
    const cost = Number(unitCost !== null && unitCost !== undefined ? unitCost : prod.costPrice) || 0;
    const isSn = (prod.hasSn === 1 || prod.hasSn === true || prod.hasSn === '1');

    if (!isSn) {
      const current = Math.max(0, Number(prod.stock !== undefined ? prod.stock : (prod.stockQty !== undefined ? prod.stockQty : 0)) || 0);
      prod.stock = current + qty;
      prod.stockQty = prod.stock;
      this.syncRecordToRemote('products', prod);
    }

    // Automatically record as expense transaction
    if (cost > 0) {
      const expenseAmount = qty * cost;
      this.addTransaction({
        type: 'expense',
        category: 'stock_purchase',
        amount: expenseAmount,
        date: now,
        refDoc: prod.sku || prod.id,
        description: `ເພີ່ມສິນຄ້າເຂົ້າສາງ SKU: ${prod.sku} (${prod.name}) ຈຳນວນ +${qty} ${prod.unit || 'ໜ່ວຍ'} (ຕົ້ນທຶນ @${cost.toLocaleString()} ₭)${notes ? ' - ' + notes : ''}`,
        paymentMethod: 'ເງິນສົດ (Cash)',
        recordedBy: (typeof window !== 'undefined' && window.App && window.App.currentUser) ? window.App.currentUser.name : 'Admin'
      });
    }

    this.notify();
    return true;
  }

  deleteProduct(id) {
    if (!id) return;
    this.markAsDeleted(id);
    this.data.products = this.data.products.filter(p => p.id !== id);
    this.data.productSerials = this.data.productSerials.filter(s => s.productId !== id);
    this.deleteFromRemote('products', id);
    this.saveLocal();
    this.notify();
  }

  // SERIAL NUMBERS CRUD
  getSerialsByProduct(productId) {
    return this.data.productSerials.filter(s => s.productId === productId);
  }

  getSerialsInStock(productId) {
    return this.data.productSerials.filter(s => s.productId === productId && s.status === 'in_stock');
  }

  addSerial(serialData) {
    const serial = {
      id: 'sn_' + Date.now() + Math.random().toString(36).substr(2, 4),
      status: 'in_stock',
      receivedDate: new Date().toISOString().split('T')[0],
      ...serialData
    };
    this.data.productSerials.push(serial);
    this.syncRecordToRemote('product_serials', serial);
    this.notify();
    return serial;
  }

  updateSerial(id, updated) {
    const idx = this.data.productSerials.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.data.productSerials[idx] = { ...this.data.productSerials[idx], ...updated };
      const cur = this.data.productSerials[idx];
      this.syncRecordToRemote('product_serials', cur);
      if (cur.productId) {
        const prod = this.getProductById(cur.productId);
        if (prod && prod.hasSn) {
          prod.stock = this.data.productSerials.filter(s => s.productId === prod.id && s.status === 'in_stock').length;
          prod.stockQty = prod.stock;
          this.syncRecordToRemote('products', prod);
        }
      }
      this.notify();
    }
  }

  deleteSerial(id) {
    const serial = this.data.productSerials.find(s => s.id === id);
    const prodId = serial ? serial.productId : null;
    this.data.productSerials = this.data.productSerials.filter(s => s.id !== id);
    this.deleteFromRemote('product_serials', id);
    if (prodId) {
      const prod = this.getProductById(prodId);
      if (prod && prod.hasSn) {
        prod.stock = this.data.productSerials.filter(s => s.productId === prod.id && s.status === 'in_stock').length;
        prod.stockQty = prod.stock;
        this.syncRecordToRemote('products', prod);
      }
    }
    this.notify();
  }

  stockInSerials(productId, serialNumbers = [], details = {}) {
    const now = new Date().toISOString().split('T')[0];
    const created = [];
    serialNumbers.forEach(sn => {
      const cleanSn = sn.trim();
      if (!cleanSn) return;
      const serial = {
        id: 'sn_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        productId,
        serialNumber: cleanSn,
        macAddress: details.macAddress || '',
        status: 'in_stock',
        purchaseOrderId: details.purchaseOrderId || null,
        warrantyMonths: details.warrantyMonths || 12,
        location: details.location || 'ສາງໃຫຍ່',
        receivedDate: details.receivedDate || now,
        notes: details.notes || 'ນຳເຂົ້າສາງ'
      };
      this.data.productSerials.push(serial);
      created.push(serial);
      this.syncRecordToRemote('product_serials', serial);
    });

    // Update product stock count and sync product
    const prod = this.getProductById(productId);
    if (prod) {
      if (prod.hasSn) {
        prod.stock = this.data.productSerials.filter(s => s.productId === prod.id && s.status === 'in_stock').length;
        prod.stockQty = prod.stock;
      }
      this.syncRecordToRemote('products', prod);

      // If added manually without a PO, automatically record as expense transaction
      const cost = Number(prod.costPrice) || 0;
      if (!details.purchaseOrderId && created.length > 0 && cost > 0) {
        const expenseAmount = created.length * cost;
        this.addTransaction({
          type: 'expense',
          category: 'stock_purchase',
          amount: expenseAmount,
          date: now,
          refDoc: prod.sku || prod.id,
          description: `ເພີ່ມ Serial Number ເຂົ້າສາງ SKU: ${prod.sku} (${prod.name}) ຈຳນວນ +${created.length} ${prod.unit || 'ໜ່ວຍ'} (ຕົ້ນທຶນ @${cost.toLocaleString()} ₭)`,
          paymentMethod: 'ເງິນສົດ (Cash)',
          recordedBy: (typeof window !== 'undefined' && window.App && window.App.currentUser) ? window.App.currentUser.name : 'Admin'
        });
      }
    }

    this.notify();
    return created;
  }

  stockOutSerial(serialId, reason = 'sold', invoiceId = null) {
    const serial = this.data.productSerials.find(s => s.id === serialId);
    if (serial) {
      serial.status = reason;
      serial.invoiceId = invoiceId;
      serial.soldDate = new Date().toISOString();
      if (reason === 'sold') {
        if (!serial.notes || serial.notes === 'ນຳເຂົ້າສາງ') {
          serial.notes = 'ຂາຍສິນຄ້າອອກ';
        }
      } else {
        serial.notes = serial.notes || 'ເບີກສິນຄ້າອອກ';
      }
      this.syncRecordToRemote('product_serials', serial);
      const prod = this.getProductById(serial.productId);
      if (prod) {
        if (prod.hasSn) {
          prod.stock = this.data.productSerials.filter(s => s.productId === prod.id && s.status === 'in_stock').length;
          prod.stockQty = prod.stock;
        }
        this.syncRecordToRemote('products', prod);
      }
      this.notify();
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // WARRANTY & SERIAL NUMBER LOOKUP
  // --------------------------------------------------------------------------
  getWarrantyInfo(keyword) {
    if (!keyword) return null;
    const cleanKw = keyword.trim().toLowerCase();

    // 1. Search in productSerials by serialNumber or macAddress
    const serial = this.data.productSerials.find(s => 
      (s.serialNumber && s.serialNumber.toLowerCase() === cleanKw) ||
      (s.macAddress && s.macAddress.toLowerCase() === cleanKw) ||
      (s.id && s.id.toLowerCase() === cleanKw)
    );

    let product = null;
    let customer = null;
    let supplier = null;
    let invoice = null;
    let po = null;

    if (serial) {
      product = this.data.products.find(p => p.id === serial.productId);
      if (serial.invoiceId) {
        invoice = this.data.documents.find(d => d.id === serial.invoiceId || d.docNumber === serial.invoiceId);
      }
      if (serial.purchaseOrderId) {
        po = this.data.purchaseOrders.find(p => p.id === serial.purchaseOrderId || p.poNumber === serial.purchaseOrderId);
      }
      if (invoice && invoice.customerId) {
        customer = this.data.customers.find(c => c.id === invoice.customerId);
      }
      if (po && po.supplierId) {
        supplier = this.data.suppliers.find(s => s.id === po.supplierId);
      } else if (product && product.supplierId) {
        supplier = this.data.suppliers.find(s => s.id === product.supplierId);
      }

      const warrantyMonths = Number(serial.warrantyMonths || (product ? 12 : 12));
      const startDateStr = serial.soldDate || serial.receivedDate || (invoice ? invoice.date : null) || (po ? po.orderDate : null);

      let expiryDate = null;
      let daysRemaining = 0;
      let isExpired = false;

      if (startDateStr) {
        const start = new Date(startDateStr);
        const exp = new Date(start);
        exp.setMonth(exp.getMonth() + warrantyMonths);
        expiryDate = exp.toISOString().split('T')[0];

        const now = new Date();
        const diffMs = exp.getTime() - now.getTime();
        daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        isExpired = daysRemaining < 0;
      }

      return {
        foundType: 'serial',
        serial,
        product,
        customer: customer || (invoice ? { name: invoice.customerName, phone: invoice.customerPhone } : null),
        supplier: supplier || (po ? { name: po.supplierName } : null),
        invoice,
        purchaseOrder: po,
        startDate: startDateStr,
        warrantyMonths,
        expiryDate,
        daysRemaining,
        isExpired
      };
    }

    // 1.1 Search across documents (Invoice, POS, Delivery Order) for items with matching SN
    let matchedDoc = null;
    let matchedItem = null;
    for (const d of (this.data.documents || [])) {
      if (!Array.isArray(d.items)) continue;
      for (const it of d.items) {
        const itemSn = String(it.sn || it.serialNumber || '');
        const itemMatch = String(it.name || '').match(/\((?:SN|S\/N|Serial)?[:\s]*([A-Za-z0-9\-_,\s]+)\)/i);
        const snList = [
          ...itemSn.split(/[,/ ]+/),
          ...(itemMatch ? itemMatch[1].split(/[,/ ]+/) : [])
        ].map(s => s.trim().toLowerCase()).filter(Boolean);

        if (snList.includes(cleanKw) || (itemSn && itemSn.toLowerCase() === cleanKw)) {
          matchedDoc = d;
          matchedItem = it;
          break;
        }
      }
      if (matchedDoc) break;
    }

    if (matchedDoc && matchedItem) {
      const prod = (matchedItem.productId && this.getProductById(matchedItem.productId)) ||
                   (this.data.products || []).find(p => (p.name && matchedItem.name && matchedItem.name.includes(p.name)) || (p.model && matchedItem.name && matchedItem.name.includes(p.model)));
      const customer = this.data.customers.find(c => c.id === matchedDoc.customerId) || { name: matchedDoc.customerName, phone: matchedDoc.phone || matchedDoc.customerPhone };
      const warrantyMonths = Number((prod && prod.warrantyMonths) || 12);
      const startDateStr = matchedDoc.date || new Date().toISOString().split('T')[0];
      const start = new Date(startDateStr);
      const exp = new Date(start);
      exp.setMonth(exp.getMonth() + warrantyMonths);
      const expiryDate = exp.toISOString().split('T')[0];
      const diffMs = exp.getTime() - new Date().getTime();
      const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      const isExpired = daysRemaining < 0;

      return {
        foundType: 'serial',
        serial: {
          serialNumber: matchedItem.sn || keyword.trim().toUpperCase(),
          status: 'sold',
          soldDate: matchedDoc.date,
          invoiceId: matchedDoc.docNumber,
          warrantyMonths
        },
        product: prod || { name: matchedItem.name, model: matchedItem.model || '-' },
        customer,
        supplier: null,
        invoice: matchedDoc,
        purchaseOrder: null,
        startDate: startDateStr,
        warrantyMonths,
        expiryDate,
        daysRemaining,
        isExpired
      };
    }

    // 2. Search in products by SKU, model, or name
    product = this.data.products.find(p => 
      (p.sku && p.sku.toLowerCase() === cleanKw) ||
      (p.model && p.model.toLowerCase() === cleanKw) ||
      (p.name && p.name.toLowerCase().includes(cleanKw))
    );

    if (product) {
      if (product.supplierId) {
        supplier = this.data.suppliers.find(s => s.id === product.supplierId);
      }
      const serials = this.data.productSerials.filter(s => s.productId === product.id);
      return {
        foundType: 'product',
        product,
        supplier,
        serialsCount: serials.length,
        inStockCount: serials.filter(s => s.status === 'in_stock').length,
        soldCount: serials.filter(s => s.status === 'sold').length,
        serials
      };
    }

    return null;
  }


  dispatchSerial(productId, invoiceId = null, specificSn = null) {
    let serial = null;
    if (specificSn) {
      const cleanSn = String(specificSn).trim().toLowerCase();
      serial = this.data.productSerials.find(s => 
        s.productId === productId && 
        s.status === 'in_stock' && 
        (s.serialNumber && s.serialNumber.trim().toLowerCase() === cleanSn)
      );
    }
    if (!serial) {
      serial = this.data.productSerials.find(s => s.productId === productId && s.status === 'in_stock');
    }
    if (serial) {
      serial.status = 'sold';
      serial.invoiceId = invoiceId;
      serial.soldDate = new Date().toISOString();
      if (!serial.notes || serial.notes === 'ນຳເຂົ້າສາງ') {
        serial.notes = 'ຂາຍສິນຄ້າອອກ';
      }
      this.syncRecordToRemote('product_serials', serial);
      const prod = this.getProductById(productId);
      if (prod && (prod.hasSn === 1 || prod.hasSn === true || prod.hasSn === '1')) {
        prod.stock = this.data.productSerials.filter(s => s.productId === prod.id && s.status === 'in_stock').length;
        prod.stockQty = prod.stock;
        this.syncRecordToRemote('products', prod);
      }
      this.notify();
      return serial;
    }
    return null;
  }

  deductProductStock(productId, qty = 1, refDoc = null, serialNumbers = null) {
    const prod = this.getProductById(productId);
    if (!prod) return false;

    const isSn = (prod.hasSn === 1 || prod.hasSn === true || prod.hasSn === '1');
    if (isSn) {
      let count = 0;
      const snList = Array.isArray(serialNumbers)
        ? serialNumbers
        : (typeof serialNumbers === 'string' ? serialNumbers.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean) : []);

      for (let i = 0; i < qty; i++) {
        const targetSn = snList[i] || null;
        const s = this.dispatchSerial(productId, refDoc, targetSn);
        if (s) count++;
      }
      return count > 0;
    } else {
      const current = Math.max(0, Number(prod.stock !== undefined ? prod.stock : (prod.stockQty !== undefined ? prod.stockQty : 0)) || 0);
      prod.stock = Math.max(0, current - qty);
      prod.stockQty = prod.stock;
      this.syncRecordToRemote('products', prod);
      this.notify();
      return true;
    }
  }

  getProductStock(productId) {
    const prod = this.getProductById(productId);
    if (!prod) return 0;
    const isSn = (prod.hasSn === 1 || prod.hasSn === true || prod.hasSn === '1');
    if (isSn) {
      if (!Array.isArray(this.data.productSerials)) return 0;
      return this.data.productSerials.filter(s => s.productId === prod.id && s.status === 'in_stock').length;
    }
    return Math.max(0, Number(prod.stock !== undefined ? prod.stock : (prod.stockQty !== undefined ? prod.stockQty : 0)) || 0);
  }

  getCategoryStats(categoryId) {
    const catProducts = this.data.products.filter(p => p.categoryId === categoryId);
    const skuCount = catProducts.length;
    let stockQty = 0;
    let valuation = 0;

    catProducts.forEach(prod => {
      const isSn = (prod.hasSn === 1 || prod.hasSn === true || prod.hasSn === '1');
      let qty = 0;
      if (isSn) {
        const inStockSerials = (this.data.productSerials || []).filter(
          s => s.productId === prod.id && s.status === 'in_stock'
        );
        qty = inStockSerials.length;
      } else {
        qty = Math.max(0, Number(prod.stock !== undefined ? prod.stock : (prod.stockQty !== undefined ? prod.stockQty : 0)) || 0);
      }
      stockQty += qty;
      valuation += qty * (Number(prod.costPrice) || 0);
    });

    return { skuCount, stockQty, valuation };
  }

  // --------------------------------------------------------------------------
  // PURCHASE ORDERS CRUD
  // --------------------------------------------------------------------------
  getPurchaseOrders() {
    return sortByNewest(this.data.purchaseOrders || []);
  }

  addPurchaseOrder(po) {
    po.id = po.id || ('po_' + Date.now());
    this.unmarkDeleted(po.id);
    if (po.poNumber) this.unmarkDeleted(po.poNumber);
    po._isLocalDraft = true;
    po._localModifiedAt = Date.now();
    if (!Array.isArray(this.data.purchaseOrders)) this.data.purchaseOrders = [];
    this.data.purchaseOrders = sortByNewest([po, ...this.data.purchaseOrders]);

    // Also save as a document file so it can be managed & viewed just like quotation & invoice
    const docPo = {
      id: po.id,
      docNumber: po.poNumber,
      docType: 'po',
      type: 'po',
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      customerName: po.supplierName,
      date: po.orderDate || new Date().toISOString().split('T')[0],
      dueDate: po.expectedDate || null,
      status: po.status || 'ordered',
      shippingCost: po.shippingCost || 0,
      subtotal: (po.items || []).reduce((acc, it) => acc + (it.total || ((it.qty || 1) * (it.unitCost || it.unitPrice || 0))), 0),
      grandTotal: po.totalAmount || 0,
      totalAmount: po.totalAmount || 0,
      notes: po.notes || '',
      items: (po.items || []).map(it => ({
        productId: it.productId,
        sku: it.sku || '',
        name: it.productName || it.name,
        qty: it.qty || it.quantity || 1,
        unitPrice: it.unitCost || it.unitPrice || 0,
        total: it.total || ((it.qty || it.quantity || 1) * (it.unitCost || it.unitPrice || 0))
      })),
      createdBy: po.createdBy || 'Admin',
      _isLocalDraft: true,
      _localModifiedAt: Date.now()
    };

    if (!Array.isArray(this.data.documents)) this.data.documents = [];
    const existingDocIdx = this.data.documents.findIndex(d => d.id === po.id || d.docNumber === po.poNumber);
    if (existingDocIdx !== -1) {
      this.data.documents[existingDocIdx] = { ...this.data.documents[existingDocIdx], ...docPo };
      this.syncRecordToRemote('documents', this.data.documents[existingDocIdx]);
    } else {
      this.data.documents.unshift(docPo);
      this.syncRecordToRemote('documents', docPo);
    }

    this.saveLocal();
    this.syncRecordToRemote('purchase_orders', po);
    this.notify();
    return po;
  }

  updatePurchaseOrder(id, updated) {
    if (!Array.isArray(this.data.purchaseOrders)) this.data.purchaseOrders = [];
    const idx = this.data.purchaseOrders.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.unmarkDeleted(id);
      if (this.data.purchaseOrders[idx].poNumber) this.unmarkDeleted(this.data.purchaseOrders[idx].poNumber);
      if (updated.poNumber) this.unmarkDeleted(updated.poNumber);
      updated._localModifiedAt = Date.now();
      this.data.purchaseOrders[idx] = { ...this.data.purchaseOrders[idx], ...updated };
      
      const dIdx = (this.data.documents || []).findIndex(d => d.id === id || d.docNumber === this.data.purchaseOrders[idx].poNumber);
      if (dIdx !== -1) {
        if (updated.status) this.data.documents[dIdx].status = updated.status;
        if (updated.totalAmount) {
          this.data.documents[dIdx].grandTotal = updated.totalAmount;
          this.data.documents[dIdx].totalAmount = updated.totalAmount;
        }
        if (updated.notes !== undefined) this.data.documents[dIdx].notes = updated.notes;
        if (updated.orderDate) {
          this.data.documents[dIdx].date = updated.orderDate;
          this.data.documents[dIdx].docDate = updated.orderDate;
        }
        if (updated.expectedDate !== undefined) {
          this.data.documents[dIdx].dueDate = updated.expectedDate || null;
          this.data.documents[dIdx].expectedDate = updated.expectedDate || null;
        }
        if (updated.items) this.data.documents[dIdx].items = updated.items;
        this.data.documents[dIdx]._localModifiedAt = Date.now();
        this.syncRecordToRemote('documents', this.data.documents[dIdx]);
      }
      this.saveLocal();
      this.syncRecordToRemote('purchase_orders', this.data.purchaseOrders[idx]);
      this.notify();
      return this.data.purchaseOrders[idx];
    }
  }

  deletePurchaseOrder(id) {
    const po = this.data.purchaseOrders.find(p => p.id === id || p.poNumber === id);
    const poId = po ? po.id : id;
    const poNum = po ? po.poNumber : id;

    this.data.purchaseOrders = this.data.purchaseOrders.filter(p => p.id !== poId && p.poNumber !== poNum && p.id !== id);
    this.deleteFromRemote('purchase_orders', poId);
    if (poNum && poNum !== poId) {
      this.deleteFromRemote('purchase_orders', poNum);
    }
    
    // Also remove from documents
    const doc = this.data.documents.find(d => d.id === poId || d.docNumber === poNum || d.id === id);
    if (doc) {
      this.data.documents = this.data.documents.filter(d => d.id !== doc.id && d.docNumber !== doc.docNumber);
      this.deleteFromRemote('documents', doc.id);
      if (doc.docNumber) this.deleteFromRemote('documents', doc.docNumber);
    } else {
      this.deleteFromRemote('documents', poId);
      if (poNum) this.deleteFromRemote('documents', poNum);
    }
    this.notify();
  }

  receivePurchaseOrder(poId) {
    const po = this.data.purchaseOrders.find(p => p.id === poId);
    if (po) {
      po.status = 'received';
      const d = this.data.documents.find(doc => doc.id === poId || doc.docNumber === po.poNumber);
      if (d) {
        d.status = 'received';
        this.syncRecordToRemote('documents', d);
      }
      this.syncRecordToRemote('purchase_orders', po);
      this.notify();
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // DOCUMENTS CRUD
  // --------------------------------------------------------------------------
  getDocuments(type = null) {
    const list = sortByNewest(this.data.documents || []);
    if (!type || type === 'all') return list;
    return list.filter(d => (d.docType === type || d.type === type));
  }

  getDocumentById(id) {
    return this.data.documents.find(d => d.id === id) || 
           this.data.purchaseOrders.find(p => p.id === id);
  }

  getDocumentByNumber(docNumber) {
    if (!docNumber) return null;
    return this.data.documents.find(d => d.docNumber === docNumber) || 
           this.data.purchaseOrders.find(p => p.poNumber === docNumber) || null;
  }

  calculateDocumentProfit(doc) {
    if (!doc) return 0;
    let initialProfit = 0;
    let hasCost = false;
    if (Array.isArray(doc.items) && doc.items.length > 0) {
      doc.items.forEach(it => {
        const qty = Number(it.quantity || it.qty || 1);
        const price = Number(it.unitPrice || it.price || 0);
        let cost = 0;
        let itemHasCost = false;

        const isService = (it.sku && String(it.sku).toUpperCase().startsWith('SRV')) ||
                          (it.name && /ບໍລິການ|ຄ່າ|ຕິດຕັ້ງ|service|labor/i.test(String(it.name)));

        if (it.costPrice !== undefined && Number(it.costPrice) > 0) {
          cost = Number(it.costPrice);
          itemHasCost = true;
        } else if (it.cost !== undefined && Number(it.cost) > 0) {
          cost = Number(it.cost);
          itemHasCost = true;
        } else if (it.productId) {
          const p = (this.data.products || []).find(prod => prod.id === it.productId);
          if (p && Number(p.costPrice || p.cost || 0) > 0) {
            cost = Number(p.costPrice || p.cost || 0);
            itemHasCost = true;
          }
        }
        if (!itemHasCost && it.sku) {
          const p = (this.data.products || []).find(prod => prod.sku && prod.sku.toLowerCase() === String(it.sku).toLowerCase());
          if (p && Number(p.costPrice || p.cost || 0) > 0) {
            cost = Number(p.costPrice || p.cost || 0);
            itemHasCost = true;
          }
        }
        if (!itemHasCost && (it.name || it.productName)) {
          const n = String(it.name || it.productName).trim().toLowerCase();
          const p = (this.data.products || []).find(prod => prod.name && prod.name.trim().toLowerCase() === n);
          if (p && Number(p.costPrice || p.cost || 0) > 0) {
            cost = Number(p.costPrice || p.cost || 0);
            itemHasCost = true;
          }
        }

        if (itemHasCost) {
          hasCost = true;
        } else if (isService) {
          cost = 0; // Pure service fee has 0 product cost (100% margin)
          hasCost = true;
        } else if (price > 0) {
          cost = price * 0.75; // Standard 25% profit margin fallback
        }

        initialProfit += (price - cost) * qty;
      });
    }

    const discount = Number(doc.discount || doc.discountAmount || 0);
    if (discount > 0) {
      initialProfit -= discount;
    }

    const docTotal = Number(doc.grandTotal || doc.totalAmount || 0);
    if (!hasCost && initialProfit <= 0 && docTotal > 0) {
      initialProfit = Math.round(docTotal * 0.25);
    }
    return Math.max(0, Math.round(initialProfit));
  }

  addDocument(doc) {
    if (!doc.id) doc.id = 'doc_' + Date.now();
    this.unmarkDeleted(doc.id);
    if (doc.docNumber) this.unmarkDeleted(doc.docNumber);
    doc._isLocalDraft = true;
    doc._localModifiedAt = Date.now();
    doc.type = doc.type || doc.docType || 'pos';
    doc.docType = doc.docType || doc.type || 'pos';
    doc.customerId = doc.customerId || doc.customer_id || 'cust_walk_in';
    doc.customerName = doc.customerName || doc.customer_name || 'ລູກຄ້າທົ່ວໄປ';
    doc.subtotal = doc.subtotal !== undefined ? doc.subtotal : (doc.grandTotal || 0);
    doc.grandTotal = doc.grandTotal !== undefined ? doc.grandTotal : (doc.subtotal || 0);
    doc.totalAmount = doc.totalAmount !== undefined ? doc.totalAmount : doc.grandTotal;
    doc.date = doc.date || new Date().toISOString().split('T')[0];
    doc.status = doc.status || 'paid';

    if (!Array.isArray(this.data.documents)) this.data.documents = [];
    this.data.documents = sortByNewest([doc, ...this.data.documents]);
    this.saveLocal();
    
    // Automatically record income transaction ONLY IF status is paid
    if (doc.status === 'paid' && (doc.docType === 'invoice' || doc.docType === 'pos')) {
      const exists = (this.data.transactions || []).some(t => t.refDoc === doc.docNumber);
      if (!exists) {
        const initialProfit = this.calculateDocumentProfit(doc);

        this.addTransaction({
          type: 'income',
          category: doc.docType === 'pos' ? 'pos_sale' : 'product_sale',
          amount: doc.grandTotal || doc.totalAmount || 0,
          profit: initialProfit,
          date: doc.date,
          refDoc: doc.docNumber,
          description: doc.docType === 'pos' ? `ບິນຂາຍໜ້າຮ້ານ POS: ${doc.docNumber}` : `ຮັບເງິນຕາມໃບເກັບເງິນ ${doc.docNumber} (${doc.customerName})`,
          paymentMethod: doc.paymentMethod || 'ເງີນໂອນ (Transfer)',
          notes: '',
          recordedBy: doc.createdBy || 'Admin'
        });
      }
    }

    this.syncRecordToRemote('documents', doc);
    this.notify();
    return doc;
  }

  updateDocument(id, updated) {
    if (!Array.isArray(this.data.documents)) this.data.documents = [];
    const idx = this.data.documents.findIndex(d => d.id === id);
    if (idx !== -1) {
      this.unmarkDeleted(id);
      if (this.data.documents[idx].docNumber) this.unmarkDeleted(this.data.documents[idx].docNumber);
      if (updated.docNumber) this.unmarkDeleted(updated.docNumber);
      updated._localModifiedAt = Date.now();
      const prevDoc = this.data.documents[idx];
      if (updated.date) updated.docDate = updated.date;
      this.data.documents[idx] = { ...prevDoc, ...updated };
      const doc = this.data.documents[idx];

      // Auto-sync income transaction strictly based on paid status
      if (doc.docType === 'invoice' || doc.docType === 'pos') {
        if (doc.status === 'paid') {
          let calcProfit = 0;
          if (Array.isArray(doc.items) && doc.items.length > 0) {
            doc.items.forEach(it => {
              const qty = Number(it.quantity || it.qty || 1);
              const price = Number(it.unitPrice || it.price || 0);
              let cost = Number(it.costPrice || it.cost || 0);
              if (cost === 0 && it.productId) {
                const p = (this.data.products || []).find(prod => prod.id === it.productId);
                if (p && Number(p.costPrice || p.cost || 0) > 0) {
                  cost = Number(p.costPrice || p.cost || 0);
                }
              }
              if (cost === 0 && price > 0) {
                cost = price * 0.75;
              }
              calcProfit += (price - cost) * qty;
            });
          }
          if (calcProfit <= 0 && (doc.grandTotal || doc.totalAmount)) {
            calcProfit = Math.round(Number(doc.grandTotal || doc.totalAmount || 0) * 0.25);
          }

          const tx = this.data.transactions.find(t => t.refDoc === doc.docNumber);
          if (tx) {
            tx.amount = doc.grandTotal || doc.totalAmount || tx.amount;
            tx.profit = Math.round(calcProfit);
            tx.date = doc.date || tx.date;
            if (doc.paymentMethod) tx.paymentMethod = doc.paymentMethod;
            this.syncRecordToRemote('transactions', tx);
          } else {
            this.addTransaction({
              type: 'income',
              category: doc.docType === 'pos' ? 'pos_sale' : 'product_sale',
              amount: doc.grandTotal || doc.totalAmount || 0,
              profit: Math.round(calcProfit),
              date: doc.date,
              refDoc: doc.docNumber,
              description: doc.docType === 'pos' ? `ບິນຂາຍໜ້າຮ້ານ POS: ${doc.docNumber}` : `ຮັບເງິນຕາມໃບເກັບເງິນ ${doc.docNumber} (${doc.customerName})`,
              paymentMethod: doc.paymentMethod || 'ເງີນໂອນ (Transfer)',
              notes: '',
              recordedBy: doc.createdBy || 'Admin'
            });
          }
        } else {
          // If status is NOT paid (unpaid, draft, cancelled, etc.), remove from income transactions
          this.data.transactions = this.data.transactions.filter(t => t.refDoc !== doc.docNumber);
        }
      }

      // Auto-sync PO status & dates if editing a PO document
      if (doc.docType === 'po' || (doc.docNumber && doc.docNumber.startsWith('PO-'))) {
        const pIdx = this.data.purchaseOrders.findIndex(p => p.id === id || p.poNumber === doc.docNumber);
        if (pIdx !== -1) {
          if (updated.status) this.data.purchaseOrders[pIdx].status = updated.status;
          if (updated.grandTotal) this.data.purchaseOrders[pIdx].totalAmount = updated.grandTotal;
          if (updated.notes !== undefined) this.data.purchaseOrders[pIdx].notes = updated.notes;
          if (updated.date) this.data.purchaseOrders[pIdx].orderDate = updated.date;
          if (updated.expectedDate !== undefined || updated.dueDate !== undefined) {
            this.data.purchaseOrders[pIdx].expectedDate = updated.expectedDate || updated.dueDate || null;
          }
          this.syncRecordToRemote('purchase_orders', this.data.purchaseOrders[pIdx]);
        }
      }

      this.syncRecordToRemote('documents', doc);
      this.notify();
    }
  }

  deleteDocument(id) {
    const doc = this.data.documents.find(d => d.id === id || d.docNumber === id);
    const targetDocId = doc ? doc.id : id;
    const docNum = doc ? doc.docNumber : id;

    if (doc) {
      this.data.transactions = this.data.transactions.filter(t => t.refDoc !== doc.docNumber && t.refDoc !== doc.id);
      if (doc.docType === 'po' || (doc.docNumber && doc.docNumber.startsWith('PO-'))) {
        const po = this.data.purchaseOrders.find(p => p.id === targetDocId || p.poNumber === docNum || p.id === id);
        if (po) {
          this.data.purchaseOrders = this.data.purchaseOrders.filter(p => p.id !== po.id && p.poNumber !== docNum);
          this.deleteFromRemote('purchase_orders', po.id);
          if (po.poNumber) this.deleteFromRemote('purchase_orders', po.poNumber);
        } else {
          this.deleteFromRemote('purchase_orders', targetDocId);
          if (docNum) this.deleteFromRemote('purchase_orders', docNum);
        }
      }
    }
    this.data.documents = this.data.documents.filter(d => d.id !== targetDocId && d.docNumber !== docNum && d.id !== id);
    this.deleteFromRemote('documents', targetDocId);
    if (docNum && docNum !== targetDocId) {
      this.deleteFromRemote('documents', docNum);
    }
    this.notify();
  }

  // --------------------------------------------------------------------------
  // PROJECTS & TASKS CRUD
  // --------------------------------------------------------------------------
  // --------------------------------------------------------------------------
  // PROJECT CATEGORIES CRUD (ໝວດງານໂຄງການໄອທີ)
  // --------------------------------------------------------------------------
  getProjectCategories() {
    return this.data.projectCategories || [];
  }

  addProjectCategory(cat) {
    if (!this.data.projectCategories) this.data.projectCategories = [];
    cat.id = cat.id || ('pcat_' + Date.now());
    this.unmarkDeleted(cat.id);
    cat._isLocalDraft = true;
    cat._localModifiedAt = Date.now();
    this.data.projectCategories.push(cat);
    this.saveLocal();
    this.syncRecordToRemote('project_categories', cat);
    this.notify();
    return cat;
  }

  updateProjectCategory(id, updated) {
    if (!this.data.projectCategories) this.data.projectCategories = [];
    const idx = this.data.projectCategories.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.unmarkDeleted(id);
      this.data.projectCategories[idx] = { 
        ...this.data.projectCategories[idx], 
        ...updated,
        _localModifiedAt: Date.now()
      };
      this.saveLocal();
      this.syncRecordToRemote('project_categories', this.data.projectCategories[idx]);
      this.notify();
      return this.data.projectCategories[idx];
    }
    return null;
  }

  deleteProjectCategory(id) {
    if (!id) return;
    this.markAsDeleted(id);
    if (!this.data.projectCategories) return;
    this.data.projectCategories = this.data.projectCategories.filter(c => c.id !== id);
    this.deleteFromRemote('project_categories', id);
    this.saveLocal();
    this.notify();
  }

  getProjects() {
    return sortByNewest(this.data.projects || []);
  }

  addProject(project) {
    project.id = 'proj_' + Date.now();
    project.progress = project.progress || 0;
    project.status = project.status || 'in_progress';
    this.data.projects = sortByNewest([project, ...(this.data.projects || [])]);
    this.syncRecordToRemote('projects', project);
    this.notify();
    return project;
  }

  updateProject(id, updated) {
    const idx = this.data.projects.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.data.projects[idx] = { ...this.data.projects[idx], ...updated };
      this.syncRecordToRemote('projects', this.data.projects[idx]);
      this.notify();
    }
  }

  deleteProject(id) {
    this.data.projects = this.data.projects.filter(p => p.id !== id);
    this.data.tasks = this.data.tasks.filter(t => t.projectId !== id);
    this.deleteFromRemote('projects', id);
    this.notify();
  }

  // --------------------------------------------------------------------------
  // PROJECT MILESTONES & PARTIAL PAYMENTS
  // --------------------------------------------------------------------------
  getProjectMilestones(projectId) {
    const proj = this.data.projects.find(p => p.id === projectId);
    return (proj && proj.milestones) ? proj.milestones : [];
  }

  addProjectMilestone(projectId, milestone) {
    const proj = this.data.projects.find(p => p.id === projectId);
    if (!proj) return null;
    if (!proj.milestones) proj.milestones = [];
    milestone.id = milestone.id || ('m_' + Date.now());
    milestone.status = milestone.status || 'pending';
    proj.milestones.push(milestone);
    this.syncRecordToRemote('projects', proj);
    this.notify();
    return milestone;
  }

  updateProjectMilestone(projectId, milestoneId, updated) {
    const proj = this.data.projects.find(p => p.id === projectId);
    if (!proj || !proj.milestones) return false;
    const idx = proj.milestones.findIndex(m => m.id === milestoneId);
    if (idx !== -1) {
      proj.milestones[idx] = { ...proj.milestones[idx], ...updated };
      this.syncRecordToRemote('projects', proj);
      this.notify();
      return true;
    }
    return false;
  }

  deleteProjectMilestone(projectId, milestoneId) {
    const proj = this.data.projects.find(p => p.id === projectId);
    if (!proj || !proj.milestones) return false;
    proj.milestones = proj.milestones.filter(m => m.id !== milestoneId);
    this.syncRecordToRemote('projects', proj);
    this.notify();
    return true;
  }

  createMilestoneInvoice(projectId, milestoneId) {
    const proj = this.data.projects.find(p => p.id === projectId);
    if (!proj || !proj.milestones) return null;
    const ms = proj.milestones.find(m => m.id === milestoneId);
    if (!ms) return null;

    const newDocNum = 'INV-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000));
    const newDoc = {
      id: 'doc_' + Date.now(),
      docNumber: newDocNum,
      docType: 'invoice',
      refDocId: proj.code,
      customerId: proj.customerId,
      customerName: proj.customerName,
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      status: ms.status === 'paid' ? 'paid' : 'sent',
      subtotal: ms.amount,
      taxRate: 0,
      taxAmount: 0,
      discount: 0,
      grandTotal: ms.amount,
      notes: `ໃບເກັບເງິນງວດໂຄງການ: ${proj.code} - ${proj.title} (${ms.name})`,
      items: [
        { sku: 'SRV-PROJECT', name: `${proj.title} - ${ms.name} (${ms.percent}%)`, qty: 1, unitPrice: ms.amount, total: ms.amount }
      ],
      createdBy: this.getCurrentUser()?.name || 'Admin'
    };

    this.addDocument(newDoc);
    ms.invoiceDocNumber = newDocNum;
    ms.status = ms.status === 'paid' ? 'paid' : 'invoiced';
    this.syncRecordToRemote('projects', proj);
    this.notify();
    return newDoc;
  }


  getTasks(projectId = null) {
    const list = sortByNewest(this.data.tasks || []);
    if (!projectId) return list;
    return list.filter(t => t.projectId === projectId);
  }

  addTask(task) {
    task.id = 'task_' + Date.now();
    task.status = task.status || 'todo';
    this.data.tasks.push(task);
    this.syncRecordToRemote('project_tasks', task);
    this.notify();
    return task;
  }

  updateTask(id, updated) {
    const idx = this.data.tasks.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.data.tasks[idx] = { ...this.data.tasks[idx], ...updated };
      this.syncRecordToRemote('project_tasks', this.data.tasks[idx]);
      this.notify();
    }
  }

  deleteTask(id) {
    this.data.tasks = this.data.tasks.filter(t => t.id !== id);
    this.deleteFromRemote('project_tasks', id);
    this.notify();
  }

  // --------------------------------------------------------------------------
  // IT SERVICE JOBS CRUD (ໜ້າວຽກໄອທີ: Onsite Support, ແປງຄອມ, ແປງປຣິນເຕີ)
  // --------------------------------------------------------------------------
  // --------------------------------------------------------------------------
  // IT JOB CATEGORIES CRUD (ປະເພດວຽກໄອທີ)
  // --------------------------------------------------------------------------
  getItJobCategories() {
    return this.data.itJobCategories || [];
  }

  addItJobCategory(cat) {
    if (!this.data.itJobCategories) this.data.itJobCategories = [];
    cat.id = cat.id || ('itcat_' + Date.now());
    cat.key = cat.key || (cat.name ? cat.name.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'job_cat');
    this.unmarkDeleted(cat.id);
    cat._isLocalDraft = true;
    cat._localModifiedAt = Date.now();
    this.data.itJobCategories.push(cat);
    this.saveLocal();
    this.syncRecordToRemote('it_job_categories', cat);
    this.notify();
    return cat;
  }

  updateItJobCategory(id, updated) {
    if (!this.data.itJobCategories) this.data.itJobCategories = [];
    const idx = this.data.itJobCategories.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.unmarkDeleted(id);
      this.data.itJobCategories[idx] = { 
        ...this.data.itJobCategories[idx], 
        ...updated,
        _localModifiedAt: Date.now()
      };
      this.saveLocal();
      this.syncRecordToRemote('it_job_categories', this.data.itJobCategories[idx]);
      this.notify();
      return this.data.itJobCategories[idx];
    }
    return null;
  }

  deleteItJobCategory(id) {
    if (!id) return;
    this.markAsDeleted(id);
    if (!this.data.itJobCategories) return;
    this.data.itJobCategories = this.data.itJobCategories.filter(c => c.id !== id);
    this.deleteFromRemote('it_job_categories', id);
    this.saveLocal();
    this.notify();
  }

  getItJobs() {
    return sortByNewest(this.data.itJobs || []);
  }

  addItJob(job) {
    job.id = 'job_' + Date.now();
    job.status = job.status || 'pending';
    job.receivedDate = job.receivedDate || new Date().toISOString().split('T')[0];
    if (!this.data.itJobs) this.data.itJobs = [];
    this.data.itJobs = sortByNewest([job, ...(this.data.itJobs || [])]);
    this.syncRecordToRemote('it_jobs', job);
    this.notify();
    return job;
  }

  updateItJob(id, updated) {
    if (!this.data.itJobs) this.data.itJobs = [];
    const idx = this.data.itJobs.findIndex(j => j.id === id);
    if (idx !== -1) {
      this.data.itJobs[idx] = { ...this.data.itJobs[idx], ...updated };
      this.syncRecordToRemote('it_jobs', this.data.itJobs[idx]);
      this.notify();
    }
  }

  deleteItJob(id) {
    if (!this.data.itJobs) return;
    this.data.itJobs = this.data.itJobs.filter(j => j.id !== id);
    this.deleteFromRemote('it_jobs', id);
    this.notify();
  }

  // --------------------------------------------------------------------------
  // EMPLOYEES CRUD
  // --------------------------------------------------------------------------
  getEmployees() {
    return sortByNewest(this.data.employees || []);
  }

  async addEmployee(emp) {
    if (!emp) return null;
    emp.id = emp.id || ('emp_' + Date.now());
    this.unmarkDeleted(emp.id);
    emp._isLocalDraft = true;
    emp.username = (emp.username || '').trim().toLowerCase();
    emp.password = (emp.password || '').trim();
    emp.joinedDate = (emp.joinedDate && String(emp.joinedDate).trim()) ? String(emp.joinedDate).trim() : new Date().toISOString().split('T')[0];
    emp.status = emp.status || 'active';
    emp.role = emp.role || 'technician';
    emp.salary = parseFloat(emp.salary) || 0;
    if (emp.password) {
      emp.passwordHash = await this.hashPassword(emp.password);
    }
    if (!Array.isArray(this.data.employees)) this.data.employees = [];
    const existingIdx = this.data.employees.findIndex(e => e.id === emp.id || (e.username && e.username.trim().toLowerCase() === emp.username));
    if (existingIdx !== -1) {
      this.data.employees[existingIdx] = { ...this.data.employees[existingIdx], ...emp };
    } else {
      this.data.employees.push(emp);
    }
    this.saveLocal();
    await this.syncRecordToRemote('employees', emp);
    this.notify();
    return emp;
  }

  async updateEmployee(id, updated) {
    if (!Array.isArray(this.data.employees)) this.data.employees = [];
    const idx = this.data.employees.findIndex(e => e.id === id);
    if (idx !== -1) {
      if (updated.username) updated.username = updated.username.trim().toLowerCase();
      if (updated.password) {
        updated.password = updated.password.trim();
        updated.passwordHash = await this.hashPassword(updated.password);
      }
      if (updated.joinedDate !== undefined && (!updated.joinedDate || !String(updated.joinedDate).trim())) {
        updated.joinedDate = this.data.employees[idx].joinedDate || new Date().toISOString().split('T')[0];
      }
      this.data.employees[idx] = { ...this.data.employees[idx], ...updated };
      this.saveLocal();
      await this.syncRecordToRemote('employees', this.data.employees[idx]);
      this.notify();
      return this.data.employees[idx];
    }
    return null;
  }

  deleteEmployee(id) {
    if (!id) return;
    this.markAsDeleted(id);
    this.data.employees = (this.data.employees || []).filter(e => e.id !== id);
    this.deleteFromRemote('employees', id);
    this.saveLocal();
    this.notify();
  }

  // --------------------------------------------------------------------------
  // CUSTOMERS CRUD
  // --------------------------------------------------------------------------
  getCustomers() {
    return sortByNewest(this.data.customers || []);
  }

  addCustomer(customer) {
    customer.id = 'cust_' + Date.now();
    customer.totalSpent = customer.totalSpent || 0;
    this.unmarkDeleted(customer.id);
    customer._isLocalDraft = true;
    this.data.customers.push(customer);
    this.syncRecordToRemote('customers', customer);
    this.saveLocal();
    this.notify();
    return customer;
  }

  updateCustomer(id, updated) {
    const idx = this.data.customers.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.data.customers[idx] = { ...this.data.customers[idx], ...updated };
      this.syncRecordToRemote('customers', this.data.customers[idx]);
      this.notify();
    }
  }

  deleteCustomer(id) {
    if (!id) return;
    this.markAsDeleted(id);
    this.data.customers = (this.data.customers || []).filter(c => c.id !== id);
    this.deleteFromRemote('customers', id);
    this.saveLocal();
    this.notify();
  }

  // --------------------------------------------------------------------------
  // TRANSACTIONS CRUD
  // --------------------------------------------------------------------------
  getTransactions() {
    // Return transactions, ensuring any income transaction tied to a document ONLY appears if the document is PAID
    const list = sortByNewest(this.data.transactions || []);
    return list.filter(t => {
      if (t.type === 'income' && t.refDoc) {
        const doc = this.data.documents.find(d => d.docNumber === t.refDoc || d.id === t.refDoc);
        if (doc && doc.status && doc.status !== 'paid') {
          return false;
        }
      }
      return true;
    });
  }

  addTransaction(tx) {
    if (tx.refDoc) {
      const existing = this.data.transactions.find(t => t.refDoc === tx.refDoc);
      if (existing) {
        Object.assign(existing, tx);
        this.syncRecordToRemote('transactions', existing);
        this.notify();
        return existing;
      }
    }
    tx.id = 'tx_' + Date.now() + Math.floor(Math.random() * 100);
    this.data.transactions = sortByNewest([tx, ...(this.data.transactions || [])]);
    this.syncRecordToRemote('transactions', tx);
    this.notify();
    return tx;
  }

  deleteTransaction(id) {
    this.data.transactions = this.data.transactions.filter(t => t.id !== id);
    this.deleteFromRemote('transactions', id);
    this.notify();
  }

  updateTransaction(id, updated) {
    const idx = this.data.transactions.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.data.transactions[idx] = { ...this.data.transactions[idx], ...updated };
      this.syncRecordToRemote('transactions', this.data.transactions[idx]);
      this.notify();
      return this.data.transactions[idx];
    }
    return null;
  }

  // --------------------------------------------------------------------------
  // BRANDS & SUPPLIERS
  // --------------------------------------------------------------------------
  getBrands() {
    return this.data.brands;
  }

  addBrand(brand) {
    brand.id = brand.id || ('br_' + Date.now());
    this.unmarkDeleted(brand.id);
    brand._isLocalDraft = true;
    brand._localModifiedAt = Date.now();
    this.data.brands.push(brand);
    this.saveLocal();
    this.syncRecordToRemote('brands', brand);
    this.notify();
    return brand;
  }

  updateBrand(id, updated) {
    const idx = this.data.brands.findIndex(b => b.id === id);
    if (idx !== -1) {
      this.unmarkDeleted(id);
      this.data.brands[idx] = { 
        ...this.data.brands[idx], 
        ...updated,
        _localModifiedAt: Date.now()
      };
      this.saveLocal();
      this.syncRecordToRemote('brands', this.data.brands[idx]);
      this.notify();
      return this.data.brands[idx];
    }
    return null;
  }

  deleteBrand(id) {
    if (!id) return;
    this.markAsDeleted(id);
    this.data.brands = this.data.brands.filter(b => b.id !== id);
    this.deleteFromRemote('brands', id);
    this.saveLocal();
    this.notify();
  }

  getSuppliers() {
    return this.data.suppliers;
  }

  addSupplier(sup) {
    sup.id = 'sup_' + Date.now();
    this.unmarkDeleted(sup.id);
    sup._isLocalDraft = true;
    this.data.suppliers.push(sup);
    this.syncRecordToRemote('suppliers', sup);
    this.saveLocal();
    this.notify();
    return sup;
  }

  updateSupplier(id, updated) {
    const idx = this.data.suppliers.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.data.suppliers[idx] = { ...this.data.suppliers[idx], ...updated };
      this.syncRecordToRemote('suppliers', this.data.suppliers[idx]);
      this.notify();
      return this.data.suppliers[idx];
    }
    return null;
  }

  deleteSupplier(id) {
    if (!id) return;
    this.markAsDeleted(id);
    this.data.suppliers = (this.data.suppliers || []).filter(s => s.id !== id);
    this.deleteFromRemote('suppliers', id);
    this.saveLocal();
    this.notify();
  }

  calculateQuotationCost(quotationDocNumber) {
    const doc = this.data.documents.find(d => d.docNumber === quotationDocNumber);
    if (!doc || !doc.items || !doc.items.length) {
      return { totalCost: 0, totalRevenue: 0, profit: 0, profitMargin: 0, items: [] };
    }

    let totalCost = 0;
    let totalRevenue = doc.totalAmount || doc.subtotal || 0;

    const itemsCostBreakdown = doc.items.map(it => {
      const prod = this.data.products.find(p => p.id === it.productId || p.name === it.name);
      // If product exists in catalog, use its costPrice; otherwise estimate 70% of quoted price
      const unitCost = prod ? prod.costPrice : Math.round((it.price || 0) * 0.7);
      const qty = it.qty || 1;
      const itemCost = unitCost * qty;
      const itemRevenue = (it.price * qty) - (it.discount || 0);
      const itemProfit = itemRevenue - itemCost;

      totalCost += itemCost;
      return {
        name: it.name,
        qty: qty,
        unitCost: unitCost,
        itemCost: itemCost,
        price: it.price,
        itemRevenue: itemRevenue,
        itemProfit: itemProfit
      };
    });

    if (!totalRevenue) {
      totalRevenue = itemsCostBreakdown.reduce((sum, i) => sum + i.itemRevenue, 0);
    }

    const profit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? ((profit / totalRevenue) * 100) : 0;

    return {
      totalCost,
      totalRevenue,
      profit,
      profitMargin: Math.round(profitMargin * 10) / 10,
      items: itemsCostBreakdown
    };
  }


  // --------------------------------------------------------------------------
  // DEVELOPED SYSTEMS (ລະບົບທີ່ມີ) & PURCHASING CLIENTS (ລູກຄ້າທີ່ຊື້)
  // --------------------------------------------------------------------------
  getDevelopedSystems() {
    this.data.developedSystems = this.data.developedSystems || [];
    const deletedSet = new Set(this.getDeletedIds());
    this.data.developedSystems = this.data.developedSystems.filter(s => s && !deletedSet.has(s.id));
    return sortByNewest(this.data.developedSystems);
  }

  addDevelopedSystem(sys) {
    if (!sys.id) sys.id = 'devsys_' + Date.now();
    this.unmarkDeleted(sys.id);
    sys._isLocalDraft = true;
    sys.createdAt = sys.createdAt || new Date().toISOString();
    this.data.developedSystems = this.data.developedSystems || [];
    this.data.developedSystems.unshift(sys);

    // Keep clientSystems in sync
    this.data.clientSystems = this.data.clientSystems || [];
    this.data.clientSystems = this.data.clientSystems.filter(c => c && c.id !== sys.id);
    this.data.clientSystems.unshift({
      id: sys.id,
      systemName: sys.name,
      customerId: 'SYSTEM_TEMPLATE',
      customerName: sys.designedBy || 'NETD IT',
      url: sys.url || '',
      techStack: JSON.stringify({
        codingStyle: sys.codingStyle || '',
        database: sys.database || '',
        designedBy: sys.designedBy || '',
        developedBy: sys.developedBy || ''
      }),
      codingStyle: sys.codingStyle || '',
      database: sys.database || '',
      designedBy: sys.designedBy || '',
      developedBy: sys.developedBy || '',
      notes: sys.notes || '',
      status: 'active'
    });

    // Sync to Supabase client_systems table
    const remoteRecord = {
      id: sys.id,
      system_name: sys.name,
      customer_id: 'SYSTEM_TEMPLATE',
      customer_name: sys.designedBy || 'NETD IT',
      domain_url: sys.url || '',
      tech_stack: JSON.stringify({
        codingStyle: sys.codingStyle || '',
        database: sys.database || '',
        designedBy: sys.designedBy || '',
        developedBy: sys.developedBy || ''
      }),
      notes: sys.notes || '',
      status: 'active'
    };
    this.syncRecordToRemote('client_systems', remoteRecord);
    this.saveLocal();
    this.notify();
    return sys;
  }

  updateDevelopedSystem(id, updated) {
    this.data.developedSystems = this.data.developedSystems || [];
    const idx = this.data.developedSystems.findIndex(s => s && s.id === id);
    if (idx !== -1) {
      this.data.developedSystems[idx] = { ...this.data.developedSystems[idx], ...updated };
      const cur = this.data.developedSystems[idx];

      // Keep clientSystems in sync
      if (this.data.clientSystems) {
        const csIdx = this.data.clientSystems.findIndex(c => c && c.id === id);
        if (csIdx !== -1) {
          this.data.clientSystems[csIdx] = {
            ...this.data.clientSystems[csIdx],
            ...cur,
            systemName: cur.name,
            url: cur.url
          };
        }
      }

      const remoteRecord = {
        id: cur.id,
        system_name: cur.name,
        customer_id: 'SYSTEM_TEMPLATE',
        customer_name: cur.designedBy || 'NETD IT',
        domain_url: cur.url || '',
        tech_stack: JSON.stringify({
          codingStyle: cur.codingStyle || '',
          database: cur.database || '',
          designedBy: cur.designedBy || '',
          developedBy: cur.developedBy || ''
        }),
        notes: cur.notes || '',
        status: 'active'
      };
      this.syncRecordToRemote('client_systems', remoteRecord);
      this.saveLocal();
      this.notify();
      return cur;
    }
    return null;
  }

  deleteDevelopedSystem(id) {
    if (!id) return;
    this.markAsDeleted(id);
    this.data.developedSystems = (this.data.developedSystems || []).filter(s => s && s.id !== id);
    if (Array.isArray(this.data.clientSystems)) {
      this.data.clientSystems = this.data.clientSystems.filter(s => s && s.id !== id);
    }
    this.deleteFromRemote('client_systems', id);
    this.saveLocal();
    this.notify();
  }

  getSystemCustomers() {
    this.data.systemCustomers = this.data.systemCustomers || [];
    const deletedSet = new Set(this.getDeletedIds());
    this.data.systemCustomers = this.data.systemCustomers.filter(s => s && !deletedSet.has(s.id));
    return sortByNewest(this.data.systemCustomers);
  }

  addSystemCustomer(cust) {
    if (!cust.id) cust.id = 'syscust_' + Date.now();
    this.unmarkDeleted(cust.id);
    cust._isLocalDraft = true;
    cust.createdAt = cust.createdAt || new Date().toISOString();
    cust.date = cust.date || new Date().toISOString().split('T')[0];
    cust.price = parseFloat(cust.price) || 0;

    // Automatically record to Financial Transactions (Income)
    if (cust.price > 0) {
      const tx = {
        type: 'income',
        category: 'product_sale',
        amount: cust.price,
        profit: cust.price,
        date: cust.date,
        refDoc: cust.id,
        description: `ຂາຍລະບົບ ${cust.systemName || 'ລະບົບ'} ໃຫ້ ${cust.customerName}`,
        paymentMethod: 'ເງີນໂອນ (Transfer)',
        notes: `ລາຍຮັບຈາກການຂາຍລະບົບ: ${cust.systemName || ''}${cust.notes ? ' - ' + cust.notes : ''}`,
        recordedBy: (typeof window !== 'undefined' && window.App && window.App.currentUser) ? window.App.currentUser.name : 'Admin'
      };
      this.addTransaction(tx);
      cust.transactionId = tx.id;
    }

    this.data.systemCustomers = this.data.systemCustomers || [];
    this.data.systemCustomers.unshift(cust);

    // Keep clientSystems in sync for backward compatibility
    this.data.clientSystems = this.data.clientSystems || [];
    this.data.clientSystems = this.data.clientSystems.filter(c => c.id !== cust.id);
    this.data.clientSystems.unshift(cust);

    // Sync to Supabase client_systems table
    const remoteRecord = {
      id: cust.id,
      system_name: cust.systemName,
      customer_id: cust.customerId || ('cust_' + Date.now()),
      customer_name: cust.customerName,
      launch_date: cust.date,
      price: cust.price,
      tech_stack: JSON.stringify({
        phone: cust.phone || '',
        address: cust.address || '',
        systemId: cust.systemId || '',
        transactionId: cust.transactionId || ''
      }),
      notes: cust.notes || '',
      status: 'active'
    };
    this.syncRecordToRemote('client_systems', remoteRecord);
    this.saveLocal();
    this.notify();
    return cust;
  }

  updateSystemCustomer(id, updated) {
    this.data.systemCustomers = this.data.systemCustomers || [];
    const idx = this.data.systemCustomers.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.data.systemCustomers[idx] = { ...this.data.systemCustomers[idx], ...updated };
      const cur = this.data.systemCustomers[idx];
      cur.price = parseFloat(cur.price) || 0;

      // Update linked income transaction if price or name or date changed
      if (cur.price > 0 && this.data.transactions) {
        const tx = this.data.transactions.find(t => t.refDoc === id || t.id === cur.transactionId);
        if (tx) {
          tx.amount = cur.price;
          tx.profit = cur.price;
          tx.date = cur.date || tx.date;
          tx.description = `ຂາຍລະບົບ ${cur.systemName || 'ລະບົບ'} ໃຫ້ ${cur.customerName}`;
          tx.notes = `ລາຍຮັບຈາກການຂາຍລະບົບ: ${cur.systemName || ''}${cur.notes ? ' - ' + cur.notes : ''}`;
          this.syncRecordToRemote('transactions', tx);
        } else {
          const newTx = {
            type: 'income',
            category: 'product_sale',
            amount: cur.price,
            profit: cur.price,
            date: cur.date || new Date().toISOString().split('T')[0],
            refDoc: cur.id,
            description: `ຂາຍລະບົບ ${cur.systemName || 'ລະບົບ'} ໃຫ້ ${cur.customerName}`,
            paymentMethod: 'ເງີນໂອນ (Transfer)',
            notes: `ລາຍຮັບຈາກການຂາຍລະບົບ: ${cur.systemName || ''}${cur.notes ? ' - ' + cur.notes : ''}`,
            recordedBy: (typeof window !== 'undefined' && window.App && window.App.currentUser) ? window.App.currentUser.name : 'Admin'
          };
          this.addTransaction(newTx);
          cur.transactionId = newTx.id;
        }
      }

      // Sync to clientSystems
      if (this.data.clientSystems) {
        const csIdx = this.data.clientSystems.findIndex(c => c.id === id);
        if (csIdx !== -1) this.data.clientSystems[csIdx] = cur;
      }

      // Sync to Supabase client_systems table
      const remoteRecord = {
        id: cur.id,
        system_name: cur.systemName,
        customer_id: cur.customerId || ('cust_' + Date.now()),
        customer_name: cur.customerName,
        launch_date: cur.date,
        price: cur.price,
        tech_stack: JSON.stringify({
          phone: cur.phone || '',
          address: cur.address || '',
          systemId: cur.systemId || '',
          transactionId: cur.transactionId || ''
        }),
        notes: cur.notes || '',
        status: 'active'
      };
      this.syncRecordToRemote('client_systems', remoteRecord);
      this.saveLocal();
      this.notify();
      return cur;
    }
    return null;
  }

  deleteSystemCustomer(id, deleteTx = true) {
    if (!id) return;
    this.markAsDeleted(id);
    const cust = (this.data.systemCustomers || []).find(c => c && c.id === id);
    this.data.systemCustomers = (this.data.systemCustomers || []).filter(c => c && c.id !== id);
    if (Array.isArray(this.data.clientSystems)) {
      this.data.clientSystems = this.data.clientSystems.filter(c => c && c.id !== id);
    }
    this.deleteFromRemote('client_systems', id);

    // Delete linked transaction
    if (deleteTx && this.data.transactions) {
      const tx = this.data.transactions.find(t => t && (t.refDoc === id || (cust && t.id === cust.transactionId)));
      if (tx) {
        this.deleteTransaction(tx.id);
      }
    }
    this.saveLocal();
    this.notify();
  }

  // Backward compatibility aliases
  getClientSystems() {
    return this.getSystemCustomers();
  }
  addClientSystem(sys) {
    return this.addSystemCustomer(sys);
  }
  updateClientSystem(id, updated) {
    return this.updateSystemCustomer(id, updated);
  }
  deleteClientSystem(id) {
    return this.deleteSystemCustomer(id);
  }

  // --------------------------------------------------------------------------
  // SETTINGS & BACKUP
  // --------------------------------------------------------------------------
  getSettings() {
    return {
      shopNameLao: 'ເນັດດີ ໄອທີ ໂຊລູຊັ່ນ',
      website: 'www.netditsolutions.com',
      ...this.data.settings
    };
  }

  async updateSettings(newSettings) {
    if (!this.data.settings) this.data.settings = {};
    const nowIso = new Date().toISOString();
    this.data.settings = { 
      id: 'setting_01',
      ...this.data.settings, 
      ...newSettings,
      updatedAt: nowIso,
      lastLocalEdit: Date.now()
    };
    if (!this.data.settings.id) this.data.settings.id = 'setting_01';

    // Persist Supabase & Worker settings locally
    if (newSettings.supabaseUrl !== undefined && typeof localStorage !== 'undefined') {
      localStorage.setItem('netd_supabase_url', newSettings.supabaseUrl || '');
    }
    if (newSettings.supabaseAnonKey !== undefined && typeof localStorage !== 'undefined') {
      localStorage.setItem('netd_supabase_key', newSettings.supabaseAnonKey || '');
    }
    if (newSettings.d1WorkerUrl !== undefined && typeof localStorage !== 'undefined') {
      localStorage.setItem('netd_worker_url', (newSettings.d1WorkerUrl || '').trim());
    }

    this.saveLocal();
    this.notify(true, false);

    // Direct Remote Sync to Supabase or Cloudflare D1
    let syncRes = null;
    try {
      syncRes = await this.syncRecordToRemote('settings', this.data.settings);
    } catch (e) {
      console.warn('Sync settings error:', e);
      syncRes = { success: false, error: e.message };
    }

    return { settings: this.data.settings, syncRes };
  }

  exportBackupJson() {
    return JSON.stringify(this.data, null, 2);
  }

  importBackupJson(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed && parsed.categories && parsed.products) {
        this.data = parsed;
        this.saveLocal();
        this.notify();
        return { success: true };
      }
      return { success: false, error: 'ຮູບແບບໄຟລ໌ JSON ບໍ່ຖືກຕ້ອງ' };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // --------------------------------------------------------------------------
  // CLOUDFLARE D1 SYNC & SECURITY
  // --------------------------------------------------------------------------
  async hashPassword(password) {
    if (!password) return '';
    try {
      const msgUint8 = new TextEncoder().encode(password);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      return btoa(password);
    }
  }

  async syncWithCloudflareD1() {
    let workerUrl = this.getWorkerUrl();
    if (!workerUrl) {
      return { success: false, error: 'ກະລຸນາໃສ່ Cloudflare Worker URL ໃນໜ້າຕັ້ງຄ່າກ່ອນ' };
    }

    try {
      // 1. Ping test
      const pingUrl = workerUrl.replace(/\/+$/, '') + '/api/ping';
      const pingRes = await fetch(pingUrl, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
      if (!pingRes.ok) {
        throw new Error(`Cloudflare D1 Ping ລົ້ມເຫຼວ (HTTP ${pingRes.status})`);
      }
      const pingContentType = pingRes.headers.get('content-type') || '';
      if (!pingContentType.includes('application/json')) {
        throw new Error('URL ທີ່ປ້ອນແມ່ນ URL ຂອງໜ້າເວັບ (Frontend), ບໍ່ແມ່ນ Worker API.');
      }
      const pingData = await pingRes.json();
      if (!pingData.success) {
        throw new Error(pingData.error || 'Cloudflare D1 ບໍ່ພ້ອມໃຊ້ງານ');
      }

      // 2. Full Sync to D1
      const syncUrl = workerUrl.replace(/\/+$/, '') + '/api/sync-all';
      const deletedSet = new Set(this.getDeletedIds());
      const cleanData = {};
      for (const [k, v] of Object.entries(this.data)) {
        if (Array.isArray(v)) {
          cleanData[k] = v.filter(item => item && !deletedSet.has(item.id) && !deletedSet.has(item.docNumber) && !deletedSet.has(item.poNumber));
        } else {
          cleanData[k] = v;
        }
      }

      const syncRes = await fetch(syncUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'netd_client',
          timestamp: new Date().toISOString(),
          data: cleanData
        })
      });

      if (!syncRes.ok) {
        throw new Error(`Sync ຂຶ້ນ Cloudflare D1 ບໍ່ສຳເລັດ (HTTP ${syncRes.status})`);
      }
      const syncResult = await syncRes.json();

      this.data.settings.lastSyncTime = new Date().toISOString();
      this.saveLocal();
      this.notify(true, true);

      return {
        success: true,
        message: 'Sync ຂໍ້ມູນກັບ Cloudflare D1 ສຳເລັດແລ້ວ',
        serverTime: pingData.server_time,
        sqliteVer: pingData.sqlite_version,
        syncedCount: syncResult.syncedCount || 'All'
      };
    } catch (err) {
      console.warn('Cloudflare D1 Sync error:', err);
      return { success: false, error: err.message };
    }
  }

  async pullFromCloudflareD1() {
    let workerUrl = this.getWorkerUrl();
    if (!workerUrl) {
      return { success: false, error: 'ກະລຸນາໃສ່ Cloudflare Worker URL ໃນໜ້າຕັ້ງຄ່າກ່ອນ' };
    }

    try {
      const pullUrl = workerUrl.replace(/\/+$/, '') + '/api/pull-all';
      const pullRes = await fetch(pullUrl, { method: 'GET', headers: { 'Accept': 'application/json' } });
      if (!pullRes.ok) {
        throw new Error(`ດຶງຂໍ້ມູນຈາກ Cloudflare D1 ບໍ່ສຳເລັດ (HTTP ${pullRes.status})`);
      }
      const result = await pullRes.json();
      if (!result.success || !result.data) {
        throw new Error(result.error || 'ຮູບແບບຂໍ້ມູນທີ່ໄດ້ຮັບຈາກ D1 ບໍ່ຖືກຕ້ອງ');
      }

      const pData = result.data;
      if (pData.settings && typeof pData.settings === 'object' && Object.keys(pData.settings).length > 0) {
        const curSettings = this.data.settings || {};
        const localEditTime = curSettings.lastLocalEdit || 0;
        const remoteUpdateTime = pData.settings.updatedAt ? new Date(pData.settings.updatedAt).getTime() : 0;

        // If local settings were modified within the last 5 minutes and are newer than remote, preserve local edits
        const isLocalNewer = (Date.now() - localEditTime < 300000) && (localEditTime > remoteUpdateTime);

        if (!isLocalNewer) {
          const curWorkerUrl = curSettings.d1WorkerUrl;
          const curSbUrl = curSettings.supabaseUrl;
          const curSbKey = curSettings.supabaseAnonKey;

          // Clean remote settings: do not overwrite local populated values with null, undefined, or empty strings
          const cleanRemote = {};
          for (const [k, v] of Object.entries(pData.settings)) {
            if (v !== null && v !== undefined && v !== '') {
              cleanRemote[k] = v;
            }
          }

          this.data.settings = { 
            ...curSettings, 
            ...cleanRemote,
            d1WorkerUrl: (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_worker_url') : '') || cleanRemote.d1WorkerUrl || curWorkerUrl || this.getWorkerUrl(),
            supabaseUrl: (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_supabase_url') : '') || cleanRemote.supabaseUrl || curSbUrl || '',
            supabaseAnonKey: (typeof localStorage !== 'undefined' ? localStorage.getItem('netd_supabase_key') : '') || cleanRemote.supabaseAnonKey || curSbKey || ''
          };
        }
      }

      const tableKeys = [
        'employees', 'customers', 'categories', 'brands', 'suppliers', 
        'products', 'productSerials', 'purchaseOrders', 'documents', 
        'projectCategories', 'projects', 'tasks', 'itJobCategories', 
        'itJobs', 'transactions', 'clientSystems', 'activityLogs'
      ];

      const deletedSet = new Set(this.getDeletedIds());
      tableKeys.forEach(tk => {
        if (Array.isArray(pData[tk])) {
          const processedRemote = pData[tk].map(item => {
            if (tk === 'documents') {
              if (!item.docType && item.type) item.docType = item.type;
              if (item.grandTotal === undefined && item.totalAmount !== undefined) item.grandTotal = item.totalAmount;
              if (item.discount === undefined && item.discountAmount !== undefined) item.discount = item.discountAmount;
              if (item.customerName === 'undefined') item.customerName = '';
              if (item.itemsJson && (!item.items || !item.items.length)) {
                try { item.items = JSON.parse(item.itemsJson); } catch (e) {}
              }
            }
            if (tk === 'products') {
              if (item.salePrice === undefined && item.sellingPrice !== undefined) item.salePrice = item.sellingPrice;
              if (item.sellingPrice === undefined && item.salePrice !== undefined) item.sellingPrice = item.salePrice;
              if (item.minStock === undefined && item.minStockAlert !== undefined) item.minStock = item.minStockAlert;
              if (item.minStockAlert === undefined && item.minStock !== undefined) item.minStockAlert = item.minStock;
              if (item.stock === undefined && item.stockQty !== undefined) item.stock = item.stockQty;
              if (item.stockQty === undefined && item.stock !== undefined) item.stockQty = item.stock;
              if (item.imageUrl === undefined && item.image_url !== undefined) item.imageUrl = item.image_url;
              if (item.imageUrl === undefined && item.image !== undefined) item.imageUrl = item.image;
              if (item.image === undefined && item.imageUrl !== undefined) item.image = item.imageUrl;
              if (isDefaultPlaceholderImage(item.imageUrl)) {
                item.imageUrl = '';
                item.image = '';
              }
              const cachedImg = this.getProductImageCache(item.id);
              if (cachedImg && (!item.imageUrl || isDefaultPlaceholderImage(item.imageUrl))) {
                item.imageUrl = cachedImg;
                item.image = cachedImg;
              }
              if (item.hasSn !== undefined) {
                item.hasSn = (item.hasSn === 1 || item.hasSn === true || item.hasSn === '1') ? 1 : 0;
              } else {
                item.hasSn = 1;
              }
              if (item.profitMargin === undefined && item.costPrice > 0 && item.salePrice > 0) {
                item.profitMargin = parseFloat((((item.salePrice - item.costPrice) / item.costPrice) * 100).toFixed(2));
              }
            }
            if (tk === 'itJobs') {
              if (!item.jobCode && item.code) item.jobCode = item.code;
              if (!item.issueDescription && item.description) item.issueDescription = item.description;
            }
            if (tk === 'purchaseOrders') {
              if (item.itemsJson && (!item.items || !item.items.length)) {
                try { item.items = JSON.parse(item.itemsJson); } catch (e) {}
              }
            }
            if (tk === 'projects') {
              if (!item.code && item.projectCode) item.code = item.projectCode;
              if (!item.title && item.name) item.title = item.name;
              if (!item.deadline && item.targetDate) item.deadline = item.targetDate;
              if (item.milestonesJson && (!item.milestones || !item.milestones.length)) {
                try { item.milestones = JSON.parse(item.milestonesJson); } catch (e) {}
              }
            }
            if (tk === 'tasks') {
              if (!item.deadline && item.dueDate) item.deadline = item.dueDate;
            }
            if (tk === 'transactions') {
              if (!item.refDoc && item.refDocId) item.refDoc = item.refDocId;
            }
            return item;
          }).filter(item => item && !deletedSet.has(item.id) && !deletedSet.has(item.docNumber) && !deletedSet.has(item.poNumber));

          if (tk === 'products' && Array.isArray(this.data.products)) {
            const locMap = new Map(this.data.products.map(p => [p.id, p]));
            processedRemote.forEach(rem => {
              if (rem && rem.id && locMap.has(rem.id)) {
                const loc = locMap.get(rem.id);
                const cachedImg = this.getProductImageCache(rem.id);
                const bestImg = (loc.imageUrl && !isDefaultPlaceholderImage(loc.imageUrl)) ? loc.imageUrl : cachedImg;
                if (bestImg && (!rem.imageUrl || isDefaultPlaceholderImage(rem.imageUrl))) {
                  rem.imageUrl = bestImg;
                  rem.image = bestImg;
                }
              }
            });
          }

          // Safe non-destructive bi-directional merge:
          // Remote records update existing or add new ones
          const remoteIds = new Set();
          const remoteDocNums = new Set();
          const mergedList = [];

          processedRemote.forEach(rem => {
            if (rem && rem.id) {
              remoteIds.add(rem.id);
              if (rem.docNumber) remoteDocNums.add(rem.docNumber);
              if (rem.poNumber) remoteDocNums.add(rem.poNumber);
              mergedList.push(rem);
            }
          });

          // Preserve any local items that are NOT deleted and not yet present in D1 (e.g. freshly created POS bills)
          let hasUnsyncedLocal = false;
          if (Array.isArray(this.data[tk])) {
            this.data[tk].forEach(loc => {
              if (!loc || !loc.id) return;
              if (deletedSet.has(loc.id)) return;
              if (loc.docNumber && deletedSet.has(loc.docNumber)) return;
              if (loc.poNumber && deletedSet.has(loc.poNumber)) return;

              const isDuplicate = remoteIds.has(loc.id) || 
                                  (loc.docNumber && remoteDocNums.has(loc.docNumber)) || 
                                  (loc.poNumber && remoteDocNums.has(loc.poNumber));
              if (!isDuplicate) {
                mergedList.unshift(loc);
                remoteIds.add(loc.id);
                if (loc.docNumber) remoteDocNums.add(loc.docNumber);
                if (loc.poNumber) remoteDocNums.add(loc.poNumber);
                hasUnsyncedLocal = true;
              }
            });
          }

          this.data[tk] = sortByNewest(mergedList);
          if (hasUnsyncedLocal) {
            this.scheduleCloudSync();
          }
        }
      });

      // Recalculate stock count for SN products from pulled productSerials
      if (this.data.products && Array.isArray(this.data.products) && this.data.productSerials && Array.isArray(this.data.productSerials)) {
        this.data.products.forEach(p => {
          if (p.hasSn) {
            const count = this.data.productSerials.filter(s => s.productId === p.id && s.status === 'in_stock').length;
            p.stock = count;
            p.stockQty = count;
          }
        });
      }

      this.data.settings.lastSyncTime = new Date().toISOString();
      this.saveLocal();
      this.notify(true, true);

      return {
        success: true,
        message: 'ດຶງຂໍ້ມູນຫຼ້າສຸດຈາກ Cloudflare D1 ສຳເລັດແລ້ວ',
        timestamp: result.timestamp
      };
    } catch (err) {
      console.warn('Cloudflare D1 Pull error:', err);
      return { success: false, error: err.message };
    }
  }

  resetToDefault() {
    this.data = JSON.parse(JSON.stringify(DEFAULT_DATABASE));
    this.saveLocal();
    this.notify();
  }
}

// Global DB Singleton instance
window.db = new DatabaseManager();
