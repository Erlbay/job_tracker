// ============================================================
// JOB & TRAINING TRACKER — CODE.GS LENGKAP + REMINDER EMAIL
// Versi Stabil - Tanpa Custom Header yang bikin Crash
// ============================================================

const SECRET_TOKEN = "xxxxxx";   
// GANTI DENGAN ID SHEET KAMU
const SS_ID = "xxxxxxx"; // Hapus "d/" di depan, cukup ID-nya saja

const SHEETS = {
  jobs: "📋 Job Tracker",
  training: "🎓 Training Tracker",
  wishlistJob: "📥 Wishlist Job",
  wishlistTraining: "📥 Wishlist Pelatihan",
  cv: "📄 CV Registry",
};

// ====================== RESPONSE HELPER ======================
// Google Apps Script otomatis mengurus CORS jika kita return TextOutput
function jsonResponse(data, status = 200) {
  // Jika ada error, kita tetap return 200 agar CORS tidak marah, tapi pesannya berisi error
  return ContentService.createTextOutput(JSON.stringify(data || { success: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ====================== MAIN POST HANDLER ======================
function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonResponse({ error: "Invalid JSON payload" });
  }

  if (body.token !== SECRET_TOKEN) {
    return jsonResponse({ error: "Unauthorized" });
  }

  const ss = SpreadsheetApp.openById(SS_ID);
  const resource = body.resource;
  const action = body.action || "get";

  // --- LOGIC GET DATA ---
  if (action === "get") {
    switch (resource) {
      case "dashboard":
        return jsonResponse({
          summary: getDashboardSummary(ss),
          followups: getFollowUps(ss)
        });
      case "jobs":        return jsonResponse(getRows(ss, SHEETS.jobs, 2));
      case "training":    return jsonResponse(getRows(ss, SHEETS.training, 2));
      case "wishlist-job": return jsonResponse(getRows(ss, SHEETS.wishlistJob, 2));
      case "wishlist-training": return jsonResponse(getRows(ss, SHEETS.wishlistTraining, 2));
      case "cv":          return jsonResponse(getRows(ss, SHEETS.cv, 2));
      default:
        return jsonResponse({ error: "Unknown resource" });
    }
  }

  // --- LOGIC ADD / UPDATE / DELETE ---
  let sheetName = "";
  let idPrefix = "";

  switch (resource) {
    case "jobs":              sheetName = SHEETS.jobs;           idPrefix = "JOB-"; break;
    case "training":          sheetName = SHEETS.training;       idPrefix = "TRN-"; break;
    case "wishlist-job":      sheetName = SHEETS.wishlistJob;    idPrefix = "WLJ-"; break;
    case "wishlist-training": sheetName = SHEETS.wishlistTraining; idPrefix = "WLT-"; break;
    case "cv":                sheetName = SHEETS.cv;             idPrefix = ""; break;
    default: 
      return jsonResponse({ error: "Invalid resource" });
  }

  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return jsonResponse({ error: "Sheet not found" });

  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  // Jika sheet kosong melompong, inisialisasi header darurat
  let headers = [];
  if (values.length > 1) {
    headers = values[1];
  } else if (values.length === 1) {
    headers = values[0];
  } else {
    return jsonResponse({ error: "Sheet kosong, tidak ada header baris ke-2" });
  }

  if (action === "add") {
    let newId = "";
    if (idPrefix) {
      // Hitung baris data (dikurangi header)
      const count = Math.max(0, values.length - 2); 
      newId = idPrefix + String(count + 1).padStart(3, '0');
      body.data["ID"] = newId;
    }
    const newRow = headers.map(h => body.data[h] || "");
    sheet.appendRow(newRow);
    return jsonResponse({ success: true, id: newId });
  }

  if (action === "update" || action === "delete") {
    const idToMatch = body.id;
    const idColIndex = headers.indexOf("ID") !== -1 ? headers.indexOf("ID") : headers.indexOf("Nama File CV");

    let rowIndex = -1;
    for (let i = 2; i < values.length; i++) {
      if (values[i][idColIndex] === idToMatch) {
        rowIndex = i + 1; // Index baris di App Script dimulai dari 1
        break;
      }
    }

    if (rowIndex === -1) return jsonResponse({ error: "ID not found" });

    if (action === "delete") {
      sheet.deleteRow(rowIndex);
      return jsonResponse({ success: true });
    }

    if (action === "update") {
      const updateRow = headers.map(h => 
        body.data.hasOwnProperty(h) ? body.data[h] : values[rowIndex - 1][headers.indexOf(h)]
      );
      sheet.getRange(rowIndex, 1, 1, updateRow.length).setValues([updateRow]);
      return jsonResponse({ success: true });
    }
  }

  return jsonResponse({ error: "Invalid action" });
}

// ====================== GET HANDLER (Untuk Test URL) ======================
function doGet(e) {
  return ContentService.createTextOutput("✅ Job Tracker Backend API is running smoothly. No CORS issues here!");
}


// ====================== HELPER FUNCTIONS ======================
function getRows(ss, sheetName, headerRowIndex = 2) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= headerRowIndex) return [];

  const headers = data[headerRowIndex - 1];
  const rows = [];

  for (let i = headerRowIndex; i < data.length; i++) {
    const row = data[i];
    if (!row.join("").trim()) continue;

    const obj = {};
    headers.forEach((h, j) => {
      if (h) {
        if (row[j] instanceof Date) {
          obj[h] = Utilities.formatDate(row[j], Session.getScriptTimeZone(), "yyyy-MM-dd");
        } else {
          obj[h] = row[j];
        }
      }
    });
    rows.push(obj);
  }
  return rows;
}

function getDashboardSummary(ss) {
  const sheet = ss.getSheetByName("📊 Dashboard");
  if (!sheet) return { error: "Dashboard sheet not found" };

  const data = sheet.getDataRange().getValues();
  try {
    return {
      totalApplied: data[3][0] || 0,
      interview:    data[3][2] || 0,
      assessment:   data[3][4] || 0,
      offered:      data[3][6] || 0,
      rejected:     data[7][0] || 0,
      ghosted:      data[7][2] || 0,
      processing:   data[7][4] || 0,
      responseRate: data[7][6] || "0%"
    };
  } catch (e) {
    return { error: "Dashboard layout error" };
  }
}

function getFollowUps(ss) {
  const jobs = getRows(ss, SHEETS.jobs, 2);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const in7Days = new Date(today);
  in7Days.setDate(today.getDate() + 7);

  const followups = { overdue: [], upcoming: [] };

  jobs.forEach(job => {
    if (!job["Follow-up Date"]) return;
    const fuDate = new Date(job["Follow-up Date"]);

    const status = (job["Status"] || "").toLowerCase();
    if (status.includes("rejected") || status.includes("offered")) return;

    const data = {
      company: job["Perusahaan"] || "-",
      position: job["Posisi"] || "-",
      status: job["Status"] || "-",
      followUpDate: job["Follow-up Date"],
      note: job["Catatan"] || ""
    };

    if (fuDate < today) {
      followups.overdue.push(data);
    } else if (fuDate <= in7Days) {
      followups.upcoming.push(data);
    }
  });

  return followups;
}