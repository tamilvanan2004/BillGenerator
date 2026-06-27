// i18n.js - Language translations dictionary and helpers

const translations = {
  en: {
    // Navigation
    dashboard: "Dashboard",
    createBill: "Create Bill",
    companySetup: "Company Setup",
    logout: "Logout",
    processing: "Processing request...",

    // General
    actions: "Actions",
    save: "Save Details",
    delete: "Delete",
    view: "View / Download",
    status: "Status",
    paid: "Paid",
    unpaid: "Unpaid",
    draft: "Draft",
    all: "All",

    // Login & Register
    signinTitle: "ApexBill",
    signinSubtitle: "Sign in to manage and generate invoices",
    emailLabel: "Email Address",
    passwordLabel: "Password",
    nameLabel: "Your Name",
    signinBtn: "Sign In",
    registerBtn: "Register",
    registerTitle: "Create Account",
    registerSubtitle: "Start generating premium invoices today",
    noAccount: "Don't have an account?",
    hasAccount: "Already have an account?",
    registerHere: "Register here",
    loginHere: "Login here",

    // Dashboard
    financialOverview: "Financial Overview",
    totalInvoiced: "Total Invoiced",
    totalPaid: "Total Paid",
    pendingAmount: "Pending Amount",
    activeBills: "Active Invoices",
    noBills: "No bills created yet.",
    billNo: "Bill No",
    customer: "Customer",
    date: "Date",
    total: "Total",

    // Company Setup
    companySetupTitle: "Company Setup",
    companySetupSubtitle: "Manage your business profile, GST settings, and invoice branding",
    companyName: "Company Name",
    address: "Street Address",
    city: "City",
    state: "State",
    zip: "ZIP / Postal Code",
    country: "Country",
    phone: "Phone Number",
    email: "Business Email",
    gst: "GSTIN (GST Number)",
    pan: "PAN Card Number",
    currency: "Currency Symbol",
    logo: "Company Logo (Drag & Drop or Click)",
    saveBtn: "Save Profile",

    // Create Bill
    createBillTitle: "Create New Invoice",
    createBillSubtitle: "Fill out the fields below to generate a new invoice PDF",
    customerDetails: "Customer Details",
    customerName: "Customer Name",
    customerEmail: "Customer Email",
    customerPhone: "Customer Phone",
    customerAddress: "Customer Address",
    billDate: "Bill Date",
    dueDate: "Due Date",
    billItems: "Invoice Line Items",
    itemDesc: "Item Description",
    qty: "Qty",
    price: "Unit Price",
    amount: "Amount",
    addItem: "Add Item Line",
    subtotal: "Subtotal",
    discount: "Discount",
    advance: "Advance Received",
    finalTotal: "Grand Total",
    notes: "Invoice Notes / Terms & Conditions",
    notesPlaceholder: "Thank you for your business! Payment is expected within 15 days.",
    generateBtn: "Generate Invoice & Save",
    editBillTitle: "Edit Invoice",
    editBillSubtitle: "Modify your client details and items below",
    updateBtn: "Update Invoice",
    billUpdated: "Bill updated successfully!",
    markPaid: "Mark as Paid",

    // Bill Preview
    billPreviewTitle: "Invoice Details",
    billPreviewSubtitle: "Preview the generated invoice details below",
    downloadPdf: "Download PDF Invoice",
    invoiceNo: "Invoice No",
    billTo: "Bill To",
    companyInfo: "From",
    item: "Item",

    // Toasts & Alerts
    profileSaved: "Company profile updated successfully!",
    profileRegistered: "Company profile registered successfully!",
    billCreated: "Bill created successfully!",
    billDeleted: "Bill deleted successfully!",
    loginSuccess: "Welcome back!",
    registerSuccess: "Account registered successfully!",
    validationErr: "Please fill out all required fields",
  },
  ta: {
    // Navigation
    dashboard: "முகப்புப்பலகை",
    createBill: "பில் உருவாக்கு",
    companySetup: "நிறுவன அமைப்பு",
    logout: "வெளியேறு",
    processing: "செயலாக்கப்படுகிறது...",

    // General
    actions: "நடவடிக்கைகள்",
    save: "விவரங்களைச் சேமி",
    delete: "நீக்கு",
    view: "காண் / பதிவிறக்கு",
    status: "நிலை",
    paid: "பணம் செலுத்தப்பட்டது",
    unpaid: "செலுத்தப்படாதது",
    draft: "வரைவு",
    all: "அனைத்தும்",

    // Login & Register
    signinTitle: "ApexBill",
    signinSubtitle: "பில்களை நிர்வகிக்க மற்றும் உருவாக்க உள்நுழையவும்",
    emailLabel: "மின்னஞ்சல் முகவரி",
    passwordLabel: "கடவுச்சொல்",
    nameLabel: "உங்கள் பெயர்",
    signinBtn: "உள்நுழைக",
    registerBtn: "பதிவு செய்க",
    registerTitle: "கணக்கை உருவாக்கு",
    registerSubtitle: "இன்றே பிரீமியம் பில்களை உருவாக்கத் தொடங்குங்கள்",
    noAccount: "கணக்கு இல்லையா?",
    hasAccount: "ஏற்கனவே கணக்கு உள்ளதா?",
    registerHere: "இங்கே பதிவு செய்க",
    loginHere: "இங்கே உள்நுழைக",

    // Dashboard
    financialOverview: "நிதி மேலோட்டம்",
    totalInvoiced: "மொத்த பில் தொகை",
    totalPaid: "பெறப்பட்ட தொகை",
    pendingAmount: "நிலுவை தொகை",
    activeBills: "செயலில் உள்ள பில்கள்",
    noBills: "பில்கள் இன்னும் உருவாக்கப்படவில்லை.",
    billNo: "பில் எண்",
    customer: "வாடிக்கையாளர்",
    date: "தேதி",
    total: "மொத்தம்",

    // Company Setup
    companySetupTitle: "நிறுவன அமைப்பு",
    companySetupSubtitle: "உங்கள் வணிக விவரங்கள், ஜி.எஸ்.டி அமைப்புகள் மற்றும் பிராண்டிங்கை நிர்வகிக்கவும்",
    companyName: "நிறுவனத்தின் பெயர்",
    address: "தெரு முகவரி",
    city: "நகரம்",
    state: "மாநிலம்",
    zip: "அஞ்சல் குறியீடு",
    country: "நாடு",
    phone: "தொலைபேசி எண்",
    email: "வணிக மின்னஞ்சல்",
    gst: "ஜி.எஸ்.டி எண் (GSTIN)",
    pan: "பான் கார்டு எண் (PAN)",
    currency: "நாணயக் குறியீடு",
    logo: "நிறுவனத்தின் லோகோ (இங்கே இழுக்கவும் அல்லது கிளிக் செய்யவும்)",
    saveBtn: "விவரங்களைச் சேமி",

    // Create Bill
    createBillTitle: "புதிய பில் உருவாக்கு",
    createBillSubtitle: "புதிய பில் PDF உருவாக்க கீழே உள்ள விவரங்களை நிரப்பவும்",
    customerDetails: "வாடிக்கையாளர் விவரங்கள்",
    customerName: "வாடிக்கையாளர் பெயர்",
    customerEmail: "வாடிக்கையாளர் மின்னஞ்சல்",
    customerPhone: "வாடிக்கையாளர் தொலைபேசி",
    customerAddress: "வாடிக்கையாளர் முகவரி",
    billDate: "பில் தேதி",
    dueDate: "செலுத்த வேண்டிய இறுதி நாள்",
    billItems: "பில் உருப்படிகள்",
    itemDesc: "பொருள் விவரம்",
    qty: "அளவு",
    price: "அலகு விலை",
    amount: "தொகை",
    addItem: "புதிய வரிசையைச் சேர்",
    subtotal: "துணை மொத்தம்",
    discount: "தள்ளுபடி",
    advance: "பெறப்பட்ட முன்பணம்",
    finalTotal: "மொத்த தொகை",
    notes: "பில் குறிப்புகள் / விதிமுறைகள் & நிபந்தனைகள்",
    notesPlaceholder: "உங்கள் வணிகத்திற்கு நன்றி! 15 நாட்களுக்குள் பணம் செலுத்தப்பட வேண்டும்.",
    generateBtn: "பில் உருவாக்கிச் சேமி",
    editBillTitle: "பில் திருத்து",
    editBillSubtitle: "வாடிக்கையாளர் மற்றும் பில் விவரங்களை மாற்றியமைக்கவும்",
    updateBtn: "பில் புதுப்பி",
    billUpdated: "பில் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டது!",
    markPaid: "பணம் செலுத்தப்பட்டதாகக் குறிக்கவும்",

    // Bill Preview
    billPreviewTitle: "பில் விவரங்கள்",
    billPreviewSubtitle: "உருவாக்கப்பட்ட பில் விவரங்களை கீழே காண்க",
    downloadPdf: "PDF பில் பதிவிறக்கு",
    invoiceNo: "பில் எண்",
    billTo: "பில் பெறுபவர்",
    companyInfo: "அனுப்புபவர்",
    item: "உருப்படி",

    // Toasts & Alerts
    profileSaved: "நிறுவனத்தின் சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது!",
    profileRegistered: "நிறுவனத்தின் சுயவிவரம் வெற்றிகரமாக பதிவு செய்யப்பட்டது!",
    billCreated: "பில் வெற்றிகரமாக உருவாக்கப்பட்டது!",
    billDeleted: "பில் வெற்றிகரமாக நீக்கப்பட்டது!",
    loginSuccess: "மீண்டும் வரவேற்கிறோம்!",
    registerSuccess: "கணக்கு வெற்றிகரமாக பதிவு செய்யப்பட்டது!",
    validationErr: "தேவையான அனைத்து புலங்களையும் நிரப்பவும்",
  }
};

export function initLanguage() {
  if (!localStorage.getItem('lang')) {
    localStorage.setItem('lang', 'en');
  }
}

export function getLanguage() {
  return localStorage.getItem('lang') || 'en';
}

export function setLanguage(lang) {
  localStorage.setItem('lang', lang);
  window.dispatchEvent(new Event('languagechange'));
}

export function t(key) {
  const lang = getLanguage();
  return translations[lang][key] || translations['en'][key] || key;
}
