/* ================================
   نظام إدارة الأسواق الحضارية
   ملف الجافاسكريبت الرئيسي (script.js)
   ================================ */

// ضع رابط جوجل شيت Web App هنا بين العلامتين
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx4o3g2qEdvdT8DHjklf1Zjmrq9URdS4hbnbnsdV_70eCgXgKLxjoqZxR5eN1iUmIJQ/exec";

const markets = {
    1: "سوق عبدالمجيد محمود",
    2: "سوق عمار بن ياسر",
    3: "سوق الأمل",
    4: "سوق المنهل",
    5: "مخطط مرور القيادات (العميد / أحمد سامح)"
};

const availableMarkets = Object.values(markets).slice(0, 4);

let currentMarket = 1;
let currentWeekStart = getSaturday(new Date());

function getSaturday(d) {
    const date = new Date(d);
    const day = date.getDay();
    const diff = (day === 6) ? 0 : -(day + 1);
    date.setDate(date.getDate() + diff);
    date.setHours(0, 0, 0, 0);
    return date;
}

function changeWeek(offset) {
    currentWeekStart.setDate(currentWeekStart.getDate() + (offset * 7));
    renderWeek();
    renderTable();
}

function resetToCurrentWeek() {
    currentWeekStart = getSaturday(new Date());
    renderWeek();
    renderTable();
}

function getWeekDays() {
    const days = [];
    const names = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
    for (let i = 0; i < 7; i++) {
        const date = new Date(currentWeekStart);
        date.setDate(date.getDate() + i);
        days.push({
            name: names[i],
            dateStr: date.toISOString().split('T')[0],
            displayDate: date.toLocaleDateString('ar-EG', { month: 'numeric', day: 'numeric' })
        });
    }
    return days;
}

function renderWeek() {
    const weekDays = getWeekDays();
    const startStr = weekDays[0].dateStr;
    const endStr = weekDays[6].dateStr;
    const text = `الأسبوع الحالي: من السبت (${startStr}) إلى الجمعة (${endStr})`;

    document.getElementById("currentWeekRange").innerText = text;
    document.getElementById("printWeekRange").innerText = text;

    const tr = document.getElementById("tableHeaders");
    tr.innerHTML = "";

    if (currentMarket !== 5) {
        tr.innerHTML = `<th class="th-market">م</th><th class="th-market">اسم الموظف</th><th class="th-market">الوظيفة</th>`;
        weekDays.forEach(day => {
            tr.innerHTML += `<th class="th-market">${day.name}<br><span style="font-size:0.75rem; opacity:0.8;">${day.displayDate}</span></th>`;
        });
        tr.innerHTML += `<th class="th-market">حذف</th>`;
    } else {
        tr.innerHTML = `
            <th class="th-inspection">م</th>
            <th class="th-inspection">اليوم</th>
            <th class="th-inspection">التاريخ</th>
            <th class="th-inspection">السوق المستهدف</th>
            <th class="th-inspection">التوقيت المتوقع</th>
            <th class="th-inspection">حالة المرور</th>
            <th class="th-inspection">الملاحظات والتوجيهات / سبب الراحة</th>
        `;
    }
}

function getEmployees(marketId) {
    const data = localStorage.getItem(`market_employees_${marketId}`);
    return data ? JSON.parse(data) : [];
}

function saveEmployees(marketId, list) {
    localStorage.setItem(`market_employees_${marketId}`, JSON.stringify(list));
}

function getAttendance(marketId, empId, dateStr) {
    return localStorage.getItem(`att_${marketId}_${empId}_${dateStr}`) || "صباحي";
}

function setAttendance(marketId, empId, dateStr, value, elem) {
    localStorage.setItem(`att_${marketId}_${empId}_${dateStr}`, value);
    updateShiftClass(elem, value);

    const reasonInput = document.getElementById(`reason_${empId}_${dateStr}`);
    if (reasonInput) {
        reasonInput.style.display = (value === "راحة") ? "block" : "none";
    }
    updateStats();
}

function updateShiftClass(selectElem, value) {
    selectElem.className = "shift-select";
    if (value === "صباحي") selectElem.classList.add("shift-morning");
    else if (value === "مسائي") selectElem.classList.add("shift-evening");
    else if (value === "راحة") selectElem.classList.add("shift-off");
    else if (value === "غائب") selectElem.classList.add("shift-absent");
}

function switchMarket(marketId) {
    currentMarket = marketId;
    document.querySelectorAll(".tab-btn").forEach((btn, idx) => {
        btn.classList.toggle("active", idx + 1 === marketId);
    });

    const title = currentMarket === 5 ? markets[5] : `تمام: ${markets[marketId]}`;
    document.getElementById("marketTitle").innerText = title;
    document.getElementById("printMarketTitle").innerText = title;
    document.getElementById("employeeFormSection").style.display = currentMarket === 5 ? "none" : "flex";

    renderWeek();
    renderTable();
}

function addEmployee() {
    const nameInput = document.getElementById("empName");
    const roleInput = document.getElementById("empRole");
    if (!nameInput.value.trim()) {
        alert("يرجى كتابة اسم الموظف");
        return;
    }

    const employees = getEmployees(currentMarket);
    employees.push({
        id: Date.now(),
        name: nameInput.value.trim(),
        role: roleInput.value.trim() || "موظف"
    });

    saveEmployees(currentMarket, employees);
    nameInput.value = "";
    roleInput.value = "";
    renderTable();
}

function deleteEmployee(id) {
    if (!confirm("هل أنت متأكد من حذف هذا الموظف؟")) return;
    let employees = getEmployees(currentMarket);
    employees = employees.filter(emp => emp.id !== id);
    saveEmployees(currentMarket, employees);
    renderTable();
}

function renderTable() {
    if (currentMarket === 5) {
        renderInspectionTable();
        return;
    }

    const employees = getEmployees(currentMarket);
    const tbody = document.getElementById("attendanceBody");
    const weekDays = getWeekDays();
    tbody.innerHTML = "";

    if (employees.length === 0) {
        tbody.innerHTML = `<tr><td colspan="11" style="padding:20px; color:var(--text-muted);">لا يوجد موظفون مضافون في ${markets[currentMarket]}. استخدم حقل الإضافة أعلاه لإدراجهم.</td></tr>`;
        document.getElementById("statsBar").innerHTML = "";
        return;
    }

    employees.forEach((emp, idx) => {
        let rowHtml = `
            <td>${idx + 1}</td>
            <td style="font-weight:700;">${emp.name}</td>
            <td>${emp.role}</td>
        `;

        weekDays.forEach(day => {
            const shift = getAttendance(currentMarket, emp.id, day.dateStr);
            const reasonKey = `off_reason_${emp.id}_${day.dateStr}`;
            const savedReason = localStorage.getItem(reasonKey) || "";

            const shiftClass =
                shift === "صباحي" ? "shift-morning" :
                shift === "مسائي" ? "shift-evening" :
                shift === "راحة" ? "shift-off" : "shift-absent";

            const isOffDisplay = (shift === "راحة") ? "block" : "none";

            rowHtml += `
                <td>
                    <select class="shift-select ${shiftClass}" onchange="setAttendance(${currentMarket}, ${emp.id}, '${day.dateStr}', this.value, this)">
                        <option value="صباحي" ${shift === "صباحي" ? "selected" : ""}>☀️ صباحي</option>
                        <option value="مسائي" ${shift === "مسائي" ? "selected" : ""}>🌙 مسائي</option>
                        <option value="راحة" ${shift === "راحة" ? "selected" : ""}>⏸️ راحة</option>
                        <option value="غائب" ${shift === "غائب" ? "selected" : ""}>❌ غائب</option>
                    </select>
                    <input type="text" id="reason_${emp.id}_${day.dateStr}" class="reason-input"
                           style="display:${isOffDisplay};" placeholder="سبب الراحة..."
                           value="${savedReason}" onchange="localStorage.setItem('${reasonKey}', this.value)">
                </td>
            `;
        });

        rowHtml += `<td><button class="btn-delete" onclick="deleteEmployee(${emp.id})">حذف</button></td>`;
        const tr = document.createElement("tr");
        tr.innerHTML = rowHtml;
        tbody.appendChild(tr);
    });

    updateStats();
}

function toggleInspectionNotes(dateStr, statusValue) {
    localStorage.setItem(`insp_status_${dateStr}`, statusValue);
    const reasonInput = document.getElementById(`insp_note_input_${dateStr}`);
    if (reasonInput) {
        reasonInput.placeholder = (statusValue === "راحة") ? "سبب الراحة / العطلة..." : "ملاحظات وتوجيهات المرور...";
    }
}

function renderInspectionTable() {
    const tbody = document.getElementById("attendanceBody");
    const weekDays = getWeekDays();

    tbody.innerHTML = "";
    weekDays.forEach((day, idx) => {
        const marketKey = `insp_target_market_${day.dateStr}`;
        const timeKey = `insp_time_${day.dateStr}`;
        const noteKey = `insp_note_${day.dateStr}`;
        const statusKey = `insp_status_${day.dateStr}`;

        const savedMarket = localStorage.getItem(marketKey) || availableMarkets[idx % availableMarkets.length];
        const savedTime = localStorage.getItem(timeKey) || "09:00 صباحاً";
        const statusVal = localStorage.getItem(statusKey) || "مجدول";
        const noteVal = localStorage.getItem(noteKey) || (statusVal === "راحة" ? "راحة أسبوعية" : "متابعة النظافة العامة والانتظام");

        let marketOptions = availableMarkets.map(m => `<option value="${m}" ${savedMarket === m ? "selected" : ""}>${m}</option>`).join("");
        const placeholderText = (statusVal === "راحة") ? "سبب الراحة / العطلة..." : "ملاحظات وتوجيهات المرور...";

        const rowHtml = `
            <td>${idx + 1}</td>
            <td style="font-weight:700;">${day.name}</td>
            <td>${day.displayDate}</td>
            <td>
                <select class="market-select" onchange="localStorage.setItem('${marketKey}', this.value)">${marketOptions}</select>
            </td>
            <td>
                <input type="text" class="input-field" style="width:110px; text-align:center;" value="${savedTime}" onchange="localStorage.setItem('${timeKey}', this.value)">
            </td>
            <td>
                <select class="status-select" onchange="toggleInspectionNotes('${day.dateStr}', this.value)">
                    <option value="مجدول" ${statusVal === "مجدول" ? "selected" : ""}>📅 مجدول</option>
                    <option value="تم المرور" ${statusVal === "تم المرور" ? "selected" : ""}>✅ تم المرور</option>
                    <option value="تم التوجيه" ${statusVal === "تم التوجيه" ? "selected" : ""}>⚠️ تم التوجيه</option>
                    <option value="راحة" ${statusVal === "راحة" ? "selected" : ""}>⏸️ راحة</option>
                </select>
            </td>
            <td>
                <input type="text" id="insp_note_input_${day.dateStr}" class="input-field" style="width:100%;" placeholder="${placeholderText}" value="${noteVal}" onchange="localStorage.setItem('${noteKey}', this.value)">
            </td>
        `;
        const tr = document.createElement("tr");
        tr.innerHTML = rowHtml;
        tbody.appendChild(tr);
    });

    document.getElementById("statsBar").innerHTML = `
        <span>القائم بالمرور: <b style="color:var(--gold-accent);">العميد / أحمد سامح</b></span>
        <span>الجدول: <b>مخطط مرور القيادات</b></span>
    `;
}

function updateStats() {
    const employees = getEmployees(currentMarket);
    const weekDays = getWeekDays();
    let morningCount = 0, eveningCount = 0;

    employees.forEach(emp => {
        weekDays.forEach(day => {
            const shift = getAttendance(currentMarket, emp.id, day.dateStr);
            if (shift === "صباحي") morningCount++;
            else if (shift === "مسائي") eveningCount++;
        });
    });

    document.getElementById("statsBar").innerHTML = `
        <span>إجمالي موظفي (${markets[currentMarket]}): <b>${employees.length}</b></span>
        <span>الوردية الصباحية: <b style="color:var(--shift-morning-text);">${morningCount}</b></span>
        <span>الوردية المسائية: <b style="color:var(--shift-evening-text);">${eveningCount}</b></span>
    `;
}

function exportToExcel() {
    const weekDays = getWeekDays();
    let csvContent = "\uFEFF";

    if (currentMarket === 5) {
        csvContent += `مخطط مرور القيادات - العميد / أحمد سامح\n`;
        csvContent += `الأسبوع: من ${weekDays[0].dateStr} إلى ${weekDays[6].dateStr}\n\n`;
        csvContent += `م,اليوم,التاريخ,السوق المستهدف,توقيت المرور,الحالة,الملاحظات وسبب الراحة\n`;

        weekDays.forEach((day, idx) => {
            const targetMarket = localStorage.getItem(`insp_target_market_${day.dateStr}`) || availableMarkets[idx % availableMarkets.length];
            const inspTime = localStorage.getItem(`insp_time_${day.dateStr}`) || "09:00 صباحاً";
            const statusVal = localStorage.getItem(`insp_status_${day.dateStr}`) || "مجدول";
            const noteVal = localStorage.getItem(`insp_note_${day.dateStr}`) || "";
            csvContent += `${idx + 1},${day.name},${day.displayDate},"${targetMarket}","${inspTime}","${statusVal}","${noteVal}"\n`;
        });
    } else {
        const employees = getEmployees(currentMarket);
        if (employees.length === 0) { alert("لا توجد بيانات لتصديرها لهذا السوق."); return; }

        csvContent += `السوق: ${markets[currentMarket]}\n`;
        csvContent += `الأسبوع: من ${weekDays[0].dateStr} إلى ${weekDays[6].dateStr}\n\n`;
        const headers = ["م", "اسم الموظف", "الوظيفة", ...weekDays.map(d => `${d.name} (${d.displayDate})`)];
        csvContent += headers.join(",") + "\n";

        employees.forEach((emp, idx) => {
            const row = [idx + 1, `"${emp.name}"`, `"${emp.role}"`];
            weekDays.forEach(day => {
                const shift = getAttendance(currentMarket, emp.id, day.dateStr);
                const reason = localStorage.getItem(`off_reason_${emp.id}_${day.dateStr}`) || "";
                const fullVal = (shift === "راحة" && reason) ? `راحة (${reason})` : shift;
                row.push(`"${fullVal}"`);
            });
            csvContent += row.join(",") + "\n";
        });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `${markets[currentMarket]}_${weekDays[0].dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function sendToGoogleSheets() {
    if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL.includes("ضع_رابط_WEB_APP_هنا")) {
        alert("يرجى إدخال رابط الـ Web App الخاص بجوجل شيت أولاً في كود الصفحة!");
        return;
    }

    const weekDays = getWeekDays();
    const payload = [];

    if (currentMarket === 5) {
        weekDays.forEach((day, idx) => {
            payload.push({
                type: "inspection",
                inspector: "العميد / أحمد سامح",
                dayName: day.name,
                date: day.dateStr,
                targetMarket: localStorage.getItem(`insp_target_market_${day.dateStr}`) || availableMarkets[idx % availableMarkets.length],
                inspTime: localStorage.getItem(`insp_time_${day.dateStr}`) || "09:00 صباحاً",
                status: localStorage.getItem(`insp_status_${day.dateStr}`) || "مجدول",
                note: localStorage.getItem(`insp_note_${day.dateStr}`) || ""
            });
        });
    } else {
        const employees = getEmployees(currentMarket);
        if (employees.length === 0) {
            alert("لا توجد بيانات موظفين لإرسالها!");
            return;
        }
        employees.forEach(emp => {
            weekDays.forEach(day => {
                const shiftVal = getAttendance(currentMarket, emp.id, day.dateStr);
                const offReason = localStorage.getItem(`off_reason_${emp.id}_${day.dateStr}`) || "";
                payload.push({
                    type: "attendance",
                    market: markets[currentMarket],
                    employeeName: emp.name,
                    role: emp.role,
                    date: day.dateStr,
                    dayName: day.name,
                    shift: shiftVal,
                    offReason: offReason
                });
            });
        });
    }

    // مؤشر التحميل البسيط
    const btnEvent = event.target;
    const originalText = btnEvent.innerText;
    btnEvent.innerText = "جاري الإرسال...";
    btnEvent.disabled = true;

    fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    }).then(() => {
        btnEvent.innerText = originalText;
        btnEvent.disabled = false;
        alert("✅ تم التصدير إلى جوجل شيت بنجاح");
    }).catch(err => {
        btnEvent.innerText = originalText;
        btnEvent.disabled = false;
        alert("❌ حدث خطأ أثناء الإرسال: " + err);
    });
}

// تشغيل العرض الأولي عند تحميل الصفحة
switchMarket(1);
