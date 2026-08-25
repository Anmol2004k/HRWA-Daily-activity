

//  const SHEET_ID = "1_CP97YyILq1BbaKmCmU-wT6pCCQueRClMUk8a8PFgNI";

// const CSV_URL =
//   `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

// // ===============================
// // SUPABASE
// // ===============================

// const SUPABASE_URL = "https://fkaaerbxjsgkavhabacr.supabase.co";
// const SUPABASE_KEY = "sb_publishable_xQSfdq9vaLCH3YSlH9fJmA_eqFMAi41";

// const supabaseClient = window.supabase.createClient(
//   SUPABASE_URL,
//   SUPABASE_KEY
// );


// ===============================
// VARIABLES
// ===============================

// let clients = [];
// let currentFilter = "ALL";

const SUPABASE_URL =
  "https://fkaaerbxjsgkavhabacr.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_xQSfdq9vaLCH3YSlH9fJmA_eqFMAi41";

const supabaseClient =
  window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );


const SHEET_ID =
  "1_CP97YyILq1BbaKmCmU-wT6pCCQueRClMUk8a8PFgNI";

const CSV_URL =
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;


let clients = [];
let currentFilter = "ALL";

let currentEmployee = null;
// ===============================
// LOAD GOOGLE SHEET
// ===============================

async function loadSheet() {
  try {

    const response = await fetch(CSV_URL);

    if (!response.ok) {
      throw new Error("Google Sheet access failed");
    }

    const csv = await response.text();

    clients = parseCSV(csv);

    await loadTodayChecks();

    document.getElementById("loading").style.display = "none";

    createFilters();

    renderClients();

    await updateDailyReport();

  } catch (error) {

    console.error(error);

    document.getElementById("loading").textContent =
      "❌ Data load nahi hua.";

  }
}

async function loadTodayChecks() {

  const today = new Date()
    .toISOString()
    .split("T")[0];

  const { data, error } = await supabaseClient
    .from("daily_checks")
    .select("*")
    .eq("check_date", today);

  if (error) {
    console.error("Supabase load error:", error);
    return;
  }

  if (!data) return;

  data.forEach(check => {

    const client = clients.find(c =>
      (c["COMPANY NAME"] || "").trim().toLowerCase() ===
      check.client_name.trim().toLowerCase()
    );

    if (!client) return;

    client["STATUS"] = check.status;
    client["CHECK-DATE"] = check.check_date;
    client["REMARK"] = check.remark || "";

  });
}
// ===============================
// CSV PARSER
// ===============================

function parseCSV(csv) {

  const rows = csv
    .trim()
    .split("\n")
    .map(row => row.split(","));

  const headers = rows
    .shift()
    .map(h => h.trim().toUpperCase());

  return rows.map(row => {

    const obj = {};

    headers.forEach((header, index) => {

      obj[header] =
        row[index]?.trim() || "";

    });

    return obj;

  });
}


// ===============================
// FILTER BUTTONS
// ===============================

function createFilters() {

  // Agar filters already bane hue hain,
  // to dobara mat banao
  if (document.querySelector(".filters")) {
    return;
  }

  const main = document.querySelector("main");

  const filters = document.createElement("div");

  filters.className = "filters";

  filters.innerHTML = `

    <button class="filter-btn active" data-filter="ALL">
      All
    </button>

    <button class="filter-btn" data-filter="OK">
      🟢 OK
    </button>

    <button class="filter-btn" data-filter="NOT OK">
      🔴 NOT OK
    </button>

    <button class="filter-btn" data-filter="PENDING">
      🟡 Pending
    </button>

  `;

  main.insertBefore(
    filters,
    document.getElementById("loading")
  );


  document
    .querySelectorAll(".filter-btn")
    .forEach(button => {

      button.addEventListener("click", () => {

        currentFilter =
          button.dataset.filter;

        document
          .querySelectorAll(".filter-btn")
          .forEach(btn =>
            btn.classList.remove("active")
          );

        button.classList.add("active");

        renderClients();

      });

    });

}

// ===============================
// RENDER CLIENTS
// ===============================

function renderClients() {

  const container =
    document.getElementById("clients");

  const searchInput =
    document.getElementById("search");

  const search =
    searchInput.value.toLowerCase();


  let filtered =
    clients.filter(client => {

      const company =
        client["COMPANY NAME"] || "";

      const email =
        client["EMAIL"] || "";

      const noc =
        client["HWRA/NOC NO."] || "";

      const status =
        client["STATUS"] || "";


      const matchesSearch =

        company
          .toLowerCase()
          .includes(search)

        ||

        email
          .toLowerCase()
          .includes(search)

        ||

        noc
          .toLowerCase()
          .includes(search);


      let matchesFilter = true;


      if (currentFilter === "OK") {

        matchesFilter =
          status.toUpperCase() === "OK";

      }


      if (currentFilter === "NOT OK") {

        matchesFilter =
          status.toUpperCase() === "NOT OK";

      }


      if (currentFilter === "PENDING") {

        matchesFilter =
          !status ||
          status.toUpperCase() === "PENDING";

      }


      return matchesSearch &&
             matchesFilter;

    });


  container.innerHTML = "";


  document.getElementById("count").textContent =
    `${filtered.length} Clients`;


  filtered.forEach(client => {

    const company =
      client["COMPANY NAME"] || "Unknown";

    const email =
      client["EMAIL"] || "-";

    const noc =
      client["HWRA/NOC NO."] || "-";

    const status =
      client["STATUS"] || "";

    const date =
      client["CHECK-DATE"] ||
      client["CHECK DATE"] ||
      "";

    const remark =
      client["REMARK"] || "";


    let statusClass = "pending";

    let statusText =
      "🟡 Pending";


    if (status.toUpperCase() === "OK") {

      statusClass = "ok";

      statusText = "🟢 OK";

    }


    if (status.toUpperCase() === "NOT OK") {

      statusClass = "notok";

      statusText = "🔴 NOT OK";

    }


    const row =
      document.createElement("div");

    row.className = "client-row";


    row.innerHTML = `

      <div>

        <div class="company">
          ${escapeHTML(company)}
        </div>

        <div class="email">
          ${escapeHTML(email)}
        </div>

      </div>


      <div class="noc">

        ${escapeHTML(noc)}

      </div>


      <div class="status ${statusClass}">

        ${statusText}

      </div>


      <div class="date">

        ${date
          ? escapeHTML(date)
          : "-"
        }

      </div>


      <div class="remark">

        ${remark
          ? escapeHTML(remark)
          : "-"
        }

      </div>


      <div class="actions">

        <button
          class="ok-btn"
          onclick="markStatus('${escapeJS(company)}', 'OK')">

          ✅ OK

        </button>


        <button
          class="notok-btn"
          onclick="markStatus('${escapeJS(company)}', 'NOT OK')">

          ❌ NOT OK

        </button>

      </div>

    `;


    container.appendChild(row);

  });

}


// ===============================
// SAVE STATUS TO SUPABASE
// ===============================

// async function markStatus(company, status) {

//   const employeeName =
//     prompt("Employee name:");

//   if (!employeeName) {

//     return;

//   }


//   let remark = "";


//   if (status === "NOT OK") {

//     remark =
//       prompt("Reason / Remark:") || "";

//   }


//   const today =
//     new Date()
//       .toISOString()
//       .split("T")[0];


//   const { error } =

//     await supabaseClient

//       .from("daily_checks")

//       .insert({

//         client_name: company,

//         status: status,

//         employee_name:
//           employeeName,

//         check_date:
//           today,

//         remark:
//           remark

//       });


//   if (error) {

//     console.error(error);

//     alert(
//       "❌ Save nahi hua:\n\n" +
//       error.message
//     );

//     return;

//   }


//   // Update screen immediately

//   const client =
//     clients.find(c =>
//       (c["COMPANY NAME"] || "") === company
//     );


//   if (client) {

//     client["STATUS"] =
//       status;

//     client["CHECK-DATE"] =
//       today;

//     client["REMARK"] =
//       remark;

//   }


//   renderClients();


//   alert(
//     "✅ Successfully saved!\n\n" +
//     company +
//     "\n" +
//     status
//   );

// }
async function markStatus(company, status) {

  if (!currentEmployee) {

    alert("Please login first.");

    return;
  }


  let remark = "";


  if (status === "NOT OK") {

    remark =
      prompt("Reason / Remark:");

  }


  const today =
    new Date()
      .toISOString()
      .split("T")[0];


  const { error } =
    await supabaseClient
      .from("daily_checks")
      .insert({

        client_name:
          company,

        status:
          status,

        employee_name:
          currentEmployee.name,

        check_date:
          today,

        remark:
          remark || ""

      });


  if (error) {

    console.error(error);

    alert(
      "❌ Save nahi hua:\n\n" +
      error.message
    );

    return;
  }


  alert(
    `✅ Saved!\n\n` +
    `Company: ${company}\n` +
    `Status: ${status}\n` +
    `Employee: ${currentEmployee.name}`
  );


  await loadTodayChecks();

  renderClients();

  await updateDailyReport();

}

// ===============================
// SEARCH
// ===============================

document
  .getElementById("search")
  .addEventListener(
    "input",
    renderClients
  );


// ===============================
// SECURITY
// ===============================

function escapeHTML(value) {

  return String(value)

    .replaceAll("&", "&amp;")

    .replaceAll("<", "&lt;")

    .replaceAll(">", "&gt;")

    .replaceAll('"', "&quot;")

    .replaceAll("'", "&#039;");

}


function escapeJS(value) {

  return String(value)
    .replaceAll("\\", "\\\\")
    .replaceAll("'", "\\'")
    .replaceAll('"', '\\"');

}


// ===============================
// START
// ===============================

 



async function updateDailyReport() {

  const today = new Date()
    .toISOString()
    .split("T")[0];

  const { data, error } = await supabaseClient
    .from("daily_checks")
    .select("client_name,status")
    .eq("check_date", today);

  if (error) {
    console.error("Daily report error:", error);
    return;
  }

  const total = clients.length;

  // Same client ko ek hi baar count karna
  const uniqueClients = new Map();

  data.forEach(row => {
    uniqueClients.set(row.client_name, row.status);
  });

  let ok = 0;
  let notOk = 0;

  uniqueClients.forEach(status => {

    if (status === "OK") {
      ok++;
    }

    if (status === "NOT OK") {
      notOk++;
    }

  });

  const checked = uniqueClients.size;

  const pending = Math.max(
    total - checked,
    0
  );

  document.getElementById("totalClients").textContent =
    total;

  document.getElementById("checkedToday").textContent =
    checked;

  document.getElementById("pendingToday").textContent =
    pending;

  document.getElementById("okToday").textContent =
    ok;

  document.getElementById("notOkToday").textContent =
    notOk;
}

// login function 


async function login() {

  const username =
    document.getElementById("username").value.trim();

  const password =
    document.getElementById("password").value.trim();

  const errorBox =
    document.getElementById("loginError");


  if (!username || !password) {

    errorBox.textContent =
      "Username aur password required hai.";

    return;
  }


  const { data, error } =
    await supabaseClient
      .from("employees")
      .select("id,name,username")
      .eq("username", username)
      .eq("password", password)
      .single();


  if (error || !data) {

    errorBox.textContent =
      "❌ Invalid username or password.";

    return;
  }


  currentEmployee = data;


  localStorage.setItem(
    "loggedEmployee",
    JSON.stringify(data)
  );


  showDashboard();

}

//Dashboard show karne ka function



function showDashboard() {

  document.getElementById("loginPage")
    .style.display = "none";

  document.getElementById("dashboardPage")
    .style.display = "block";


  document.getElementById("loggedEmployee")
    .textContent =
      `👤 ${currentEmployee.name}`;


  loadSheet();

}

// logout 

function logout() {

  localStorage.removeItem("loggedEmployee");

  currentEmployee = null;

  location.reload();

}

//Existing employee session automatically load karo

const savedEmployee =
  localStorage.getItem("loggedEmployee");


if (savedEmployee) {

  currentEmployee =
    JSON.parse(savedEmployee);

  showDashboard();

}

 
