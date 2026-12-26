
import { supabase } from "../supabase.js";

/* =====================================
   1. AUTHENTICATION
===================================== */

const authScreen = document.getElementById("auth-screen");
const appShell = document.querySelector(".app-shell");
const loginForm = document.getElementById("login-form");
const loginFeedback = document.getElementById("login-feedback");
const loginButton = document.getElementById("login-button");
const logoutButton = document.getElementById("logout-button");
const welcomeName = document.getElementById("welcome-name");

let currentSession = null;
let currentUserId = null;
let coupleSpaceId = null;
let moodChannel = null;

let moodRequestNumber = 0;
let profileRequestNumber = 0;

function updateAuthView(session) {
  authScreen.hidden = Boolean(session);
  appShell.hidden = !session;
}

async function loadWelcomeName(session) {
  const requestNumber = ++profileRequestNumber;

  if (!session) {
    welcomeName.textContent = "there";
    return;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("user_id", session.user.id)
    .single();

  if (requestNumber !== profileRequestNumber) return;

  if (error) {
    console.error("Profile error:", error.message);
    welcomeName.textContent = "there";
    return;
  }

  welcomeName.textContent = profile?.display_name || "there";
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginButton.disabled = true;
  loginButton.textContent = "Signing in...";
  loginFeedback.textContent = "";

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      loginFeedback.textContent =
        "Login failed. Please check your email and password.";
      console.error(error.message);
    }
  } catch (error) {
    loginFeedback.textContent = "Something went wrong. Please try again.";
    console.error(error);
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Enter our little world";
  }
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Logout failed:", error.message);
    alert("Could not log out. Please try again.");
  }

  logoutButton.disabled = false;
});


/* =====================================
   2. MOOD DATA
===================================== */

const moodInfo = {
  "Happy": "😆",
  "Loved": "🥰",
  "Sad": "🥺",
  "Bored": "😴",
  "Upset": "😤",
  "Calm": "😌",
  "Want some space": "🧘",
  "Overthinking": "💭",
  "Need comfort": "🤍",
  "Busy": "📚",
  "Tired": "🌙",
  "Okay": "🌷"
};

let selectedMood = "";

const moodFeedback = document.getElementById("mood-feedback");
const moodSyncStatus = document.getElementById("mood-sync-status");
const moodNote = document.getElementById("mood-note");
const saveMoodButton = document.getElementById("save-mood");
const sharedMoodList = document.getElementById("shared-mood-list");

function chooseMood(mood) {
  if (!moodInfo[mood]) return;

  selectedMood = mood;

  document.querySelectorAll(".mood-choice").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.mood === mood
    );
  });

  document.getElementById("current-mood-emoji").textContent =
    moodInfo[mood];

  document.getElementById("current-mood-title").textContent = mood;

  document.getElementById("current-mood-time").textContent =
    "Ready to save your update";
}

document.querySelectorAll(".mood-choice").forEach(button => {
  button.addEventListener("click", () => {
    chooseMood(button.dataset.mood);
  });
});

function formatMoodTime(timestamp) {
  if (!timestamp) return "Time unavailable";

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "Time unavailable";

  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}


/* =====================================
   3. RENDER SHARED MOODS
===================================== */

function createMoodCard(label, record, isPartner = false) {
  const card = document.createElement("div");
  card.className = `shared-mood-person${isPartner ? " partner" : ""}`;

  const personLabel = document.createElement("div");
  personLabel.className = "person-label";
  personLabel.textContent = label;

  card.appendChild(personLabel);

  if (!record) {
    const empty = document.createElement("p");
    empty.className = "empty-mood";
    empty.textContent = "No mood update yet.";
    card.appendChild(empty);
    return card;
  }

  const moodRow = document.createElement("div");
  moodRow.className = "person-mood";

  const emoji = document.createElement("span");
  emoji.className = "person-emoji";
  emoji.textContent = moodInfo[record.mood] || "🤍";

  const moodName = document.createElement("strong");
  moodName.textContent = record.mood;

  moodRow.append(emoji, moodName);
  card.appendChild(moodRow);

  if (record.note) {
    const note = document.createElement("p");
    note.className = "person-note";
    note.textContent = record.note;
    card.appendChild(note);
  }

  const time = document.createElement("p");
  time.className = "person-time";
  time.textContent = `Updated ${formatMoodTime(record.updated_at)}`;

  card.appendChild(time);

  return card;
}

function renderSharedMoods(records) {
  const myMood = records.find(
    record => record.created_by === currentUserId
  );

  const partnerMood = records.find(
    record => record.created_by !== currentUserId
  );

  sharedMoodList.replaceChildren();

  sharedMoodList.append(
    createMoodCard("You", myMood),
    createMoodCard("Your partner", partnerMood, true)
  );

  const homeMoodList = document.getElementById("home-shared-moods");

  if (homeMoodList) {
    homeMoodList.replaceChildren();

    homeMoodList.append(
      createMoodCard("Your Mood", myMood),
      createMoodCard("Your Partner", partnerMood, true)
    );
  }

  if (myMood) {
    chooseMood(myMood.mood);
    moodNote.value = myMood.note || "";

    document.getElementById("current-mood-time").textContent =
      `Updated ${formatMoodTime(myMood.updated_at)}`;

    document.getElementById("home-mood-message").textContent =
      `Your current mood: ${moodInfo[myMood.mood]} ${myMood.mood}`;
  } else {
    selectedMood = "";
    moodNote.value = "";

    document.querySelectorAll(".mood-choice").forEach(button => {
      button.classList.remove("selected");
    });

    document.getElementById("current-mood-emoji").textContent = "🤍";
    document.getElementById("current-mood-title").textContent = "Not set yet";

    document.getElementById("current-mood-time").textContent =
      "Choose a mood below";

    document.getElementById("home-mood-message").textContent =
      "Your mood hasn't been set yet.";
  }

  moodSyncStatus.textContent =
    "Your shared moods are up to date.";

  const homeStatus = document.getElementById("home-mood-sync-status");

  if (homeStatus) {
    homeStatus.textContent = "Your shared moods are up to date. ♡";
  }
}


/* =====================================
   4. MOOD HISTORY
===================================== */

const historyList = document.getElementById("history-list");
const historyStatus = document.getElementById("history-status");
const historyFilter = document.getElementById("history-filter");
const loadMoreHistoryButton = document.getElementById("load-more-history");

const HISTORY_PAGE_SIZE = 10;

let historyOffset = 0;
let historyHasMore = true;
let historyRequestNumber = 0;

function createHistoryEntry(record) {
  const isMine = record.created_by === currentUserId;

  const entry = document.createElement("article");
  entry.className = `history-entry${isMine ? "" : " partner-entry"}`;

  const header = document.createElement("div");
  header.className = "history-entry-header";

  const person = document.createElement("span");
  person.className = "history-person";
  person.textContent = isMine ? "You" : "Your partner";

  const date = document.createElement("span");
  date.className = "history-date";
  date.textContent = formatMoodTime(record.created_at);

  header.append(person, date);

  const moodRow = document.createElement("div");
  moodRow.className = "history-mood";

  const emoji = document.createElement("span");
  emoji.className = "history-emoji";
  emoji.textContent = moodInfo[record.mood] || "🤍";

  const moodName = document.createElement("strong");
  moodName.textContent = record.mood;

  moodRow.append(emoji, moodName);

  entry.append(header, moodRow);

  if (record.note) {
    const note = document.createElement("p");
    note.className = "history-note";
    note.textContent = record.note;
    entry.appendChild(note);
  }

  return entry;
}

async function loadHistory({ reset = true } = {}) {
  if (!historyList || !historyStatus || !historyFilter) return;

  if (!currentUserId || !coupleSpaceId) {
    historyStatus.textContent = "Please log in to view mood history.";
    historyList.replaceChildren();
    loadMoreHistoryButton.hidden = true;
    return;
  }

  const requestNumber = ++historyRequestNumber;

  if (reset) {
    historyOffset = 0;
    historyHasMore = true;
    historyList.replaceChildren();
    historyStatus.textContent = "Loading mood history...";
  }

  loadMoreHistoryButton.disabled = true;
  loadMoreHistoryButton.hidden = true;

  let query = supabase
    .from("mood_history")
    .select("id, space_id, created_by, mood, note, created_at")
    .eq("space_id", coupleSpaceId)
    .order("created_at", { ascending: false });

  const filter = historyFilter.value;

  if (filter === "mine") {
    query = query.eq("created_by", currentUserId);
  } else if (filter === "partner") {
    query = query.neq("created_by", currentUserId);
  }

  const from = historyOffset;
  const to = from + HISTORY_PAGE_SIZE - 1;

  const { data, error } = await query.range(from, to);

  if (requestNumber !== historyRequestNumber) return;

  loadMoreHistoryButton.disabled = false;

  if (error) {
    console.error("Mood history error:", error.message);
    historyStatus.textContent =
      "Couldn't load mood history. Please try again.";
    loadMoreHistoryButton.hidden = true;
    return;
  }

  const records = (data || []).filter(
    record => moodInfo[record.mood]
  );

  if (reset && records.length === 0) {
    historyStatus.textContent = "No mood history yet. Your moments will appear here. ♡";
    historyList.replaceChildren();
    historyHasMore = false;
    loadMoreHistoryButton.hidden = true;
    return;
  }

  records.forEach(record => {
    historyList.appendChild(createHistoryEntry(record));
  });

  historyOffset += (data || []).length;
  historyHasMore = (data || []).length === HISTORY_PAGE_SIZE;

  if (historyList.children.length === 0) {
    historyStatus.textContent = "No mood updates found for this filter.";
  } else {
    historyStatus.textContent =
      `Showing ${historyList.children.length} mood updates.`;
  }

  loadMoreHistoryButton.hidden = !historyHasMore;
}

if (historyFilter) {
  historyFilter.addEventListener("change", () => {
    loadHistory({ reset: true });
  });
}

if (loadMoreHistoryButton) {
  loadMoreHistoryButton.addEventListener("click", () => {
    if (historyHasMore) {
      loadHistory({ reset: false });
    }
  });
}


/* =====================================
   5. LOAD MOODS FROM SUPABASE
===================================== */

async function loadMoodRecords() {
  if (!coupleSpaceId || !currentUserId) return;

  const requestNumber = ++moodRequestNumber;

  const { data, error } = await supabase
    .from("mood_updates")
    .select("id, space_id, created_by, mood, note, updated_at")
    .eq("space_id", coupleSpaceId)
    .order("updated_at", { ascending: false });

  if (requestNumber !== moodRequestNumber) return;

  if (error) {
    console.error("Could not load moods:", error.message);
    moodSyncStatus.textContent = "Could not load shared moods.";
    return;
  }

  const validRecords = (data || []).filter(
    record => moodInfo[record.mood]
  );

  renderSharedMoods(validRecords);

  moodSyncStatus.textContent =
    "Your shared moods are up to date.";

  const historyPage = document.getElementById("page-history");

  if (historyPage?.classList.contains("active")) {
    await loadHistory({ reset: true });
  }
}


/* =====================================
   6. SAVE MOOD TO SUPABASE
===================================== */

saveMoodButton.addEventListener("click", async () => {
  if (!selectedMood) {
    moodFeedback.textContent = "Choose a mood first, then save it.";
    return;
  }

  if (!currentUserId || !coupleSpaceId) {
    moodFeedback.textContent =
      "Your shared space is not connected. Please try logging in again.";
    return;
  }

  saveMoodButton.disabled = true;
  saveMoodButton.textContent = "Saving...";
  moodFeedback.textContent = "";

  const note = moodNote.value.trim();

  const { error } = await supabase
    .from("mood_updates")
    .upsert(
      {
        space_id: coupleSpaceId,
        created_by: currentUserId,
        mood: selectedMood,
        note: note || null,
        updated_at: new Date().toISOString()
      },
      {
        onConflict: "space_id,created_by"
      }
    );

  saveMoodButton.disabled = false;
  saveMoodButton.textContent = "Save my mood";

  if (error) {
    console.error("Mood save error:", error.message);
    moodFeedback.textContent =
      "Couldn't save your mood. Please try again.";
    return;
  }

  moodFeedback.textContent = "Your mood has been saved! ♡";

  document.getElementById("current-mood-time").textContent =
    "Updated just now";

  await loadMoodRecords();

  // Refresh history after saving, if the history page is open.
  const historyPage = document.getElementById("page-history");

  if (historyPage?.classList.contains("active")) {
    await loadHistory({ reset: true });
  }
});


/* =====================================
   7. REALTIME SUBSCRIPTION
===================================== */

async function connectMoodRealtime() {
  if (!coupleSpaceId) return;

  if (moodChannel) {
    await supabase.removeChannel(moodChannel);
    moodChannel = null;
  }

  moodChannel = supabase
    .channel(`mood-updates-${coupleSpaceId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "mood_updates",
        filter: `space_id=eq.${coupleSpaceId}`
      },
      async () => {
        await loadMoodRecords();
      }
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        moodSyncStatus.textContent =
          "Connected · Mood updates are live ♡";
      } else if (status === "CHANNEL_ERROR") {
        moodSyncStatus.textContent =
          "Live connection unavailable. You can still refresh the page.";
      }
    });
}


/* =====================================
   8. INITIALIZE SHARED SPACE
===================================== */

async function initializeMoodSharing(session) {
  if (!session) {
    currentSession = null;
    currentUserId = null;
    coupleSpaceId = null;

    moodRequestNumber++;
    historyRequestNumber++;

    if (moodChannel) {
      await supabase.removeChannel(moodChannel);
      moodChannel = null;
    }

    sharedMoodList.replaceChildren();

    if (historyList) {
      historyList.replaceChildren();
    }

    if (historyStatus) {
      historyStatus.textContent = "Please log in to view mood history.";
    }

    if (loadMoreHistoryButton) {
      loadMoreHistoryButton.hidden = true;
    }

    moodSyncStatus.textContent =
      "Please log in to view shared moods.";

    return;
  }

  if (
    currentSession?.user?.id === session.user.id &&
    coupleSpaceId
  ) {
    return;
  }

  currentSession = session;
  currentUserId = session.user.id;
  coupleSpaceId = null;

  moodRequestNumber++;
  historyRequestNumber++;

  if (moodChannel) {
    await supabase.removeChannel(moodChannel);
    moodChannel = null;
  }

  moodSyncStatus.textContent =
    "Connecting to your shared space...";

  const { data: membership, error } = await supabase
    .from("couple_members")
    .select("space_id")
    .eq("user_id", currentUserId)
    .single();

  if (currentUserId !== session.user.id) return;

  if (error || !membership) {
    console.error("Membership error:", error?.message);

    moodSyncStatus.textContent =
      "Could not find your shared space. Please check your membership setup.";

    return;
  }

  coupleSpaceId = membership.space_id;

  await loadMoodRecords();

  if (currentUserId !== session.user.id) return;

  await connectMoodRealtime();
}


/* =====================================
   9. AUTH STATE LISTENER
===================================== */

supabase.auth.onAuthStateChange((_event, session) => {
  updateAuthView(session);

  setTimeout(async () => {
    await loadWelcomeName(session);
    await initializeMoodSharing(session);
  }, 0);
});

const { data: sessionData, error: sessionError } =
  await supabase.auth.getSession();

if (sessionError) {
  console.error("Session error:", sessionError.message);
}

updateAuthView(sessionData.session);
await loadWelcomeName(sessionData.session);
await initializeMoodSharing(sessionData.session);


/* =====================================
   10. NAVIGATION
===================================== */

const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".nav-link");

function showPage(pageName) {
  pages.forEach(page => {
    page.classList.toggle(
      "active",
      page.id === `page-${pageName}`
    );
  });

  navLinks.forEach(link => {
    link.classList.toggle(
      "active",
      link.dataset.page === pageName
    );
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (pageName === "history") {
    loadHistory({ reset: true });
  }
}

navLinks.forEach(link => {
  link.addEventListener("click", () => {
    showPage(link.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});


/* =====================================
   11. CALENDAR SYSTEM - LOCAL ONLY
===================================== */

let visibleMonth = new Date();
let recordedPeriods = [];

try {
  recordedPeriods = JSON.parse(
    localStorage.getItem("owl-periods-preview") || "[]"
  );

  if (!Array.isArray(recordedPeriods)) {
    recordedPeriods = [];
  }
} catch {
  recordedPeriods = [];
}

const monthTitle = document.getElementById("month-title");
const calendarDays = document.getElementById("calendar-days");

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function isRecordedPeriod(date) {
  const key = dateKey(date);

  return recordedPeriods.some(period => {
    return key >= period.start && key <= period.end;
  });
}

function renderPeriodList() {
  const list = document.getElementById("period-list");

  if (!recordedPeriods.length) {
    list.innerHTML =
      '<p class="muted tiny">No periods recorded yet.</p>';
    return;
  }

  list.innerHTML = "";

  recordedPeriods.forEach((period, index) => {
    const row = document.createElement("div");
    row.className = "period-entry";

    const label = document.createElement("span");
    label.textContent = `${period.start} — ${period.end}`;

    const remove = document.createElement("button");
    remove.textContent = "Remove";

    remove.setAttribute(
      "aria-label",
      `Remove period ${period.start} to ${period.end}`
    );

    remove.addEventListener("click", () => {
      recordedPeriods.splice(index, 1);
      savePeriods();
    });

    row.append(label, remove);
    list.appendChild(row);
  });
}

function savePeriods() {
  localStorage.setItem(
    "owl-periods-preview",
    JSON.stringify(recordedPeriods)
  );

  renderCalendar();
  renderPeriodList();
}

function renderCalendar() {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();

  monthTitle.textContent = visibleMonth.toLocaleDateString(
    "en-US",
    {
      month: "long",
      year: "numeric"
    }
  );

  calendarDays.innerHTML = "";

  const offset =
    (new Date(year, month, 1).getDay() + 6) % 7;

  const totalDays =
    new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < offset; i++) {
    const blank = document.createElement("span");
    blank.className = "calendar-day empty";
    calendarDays.appendChild(blank);
  }

  for (let day = 1; day <= totalDays; day++) {
    const cell = document.createElement("span");
    const date = new Date(year, month, day);

    cell.className = "calendar-day";
    cell.textContent = day;

    if (isRecordedPeriod(date)) {
      cell.classList.add("period-day");
    }

    const today = new Date();

    if (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    ) {
      cell.classList.add("today");
    }

    calendarDays.appendChild(cell);
  }
}

document.getElementById("prev-month").addEventListener("click", () => {
  visibleMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() - 1,
    1
  );

  renderCalendar();
});

document.getElementById("next-month").addEventListener("click", () => {
  visibleMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
    1
  );

  renderCalendar();
});

document.getElementById("save-period").addEventListener("click", () => {
  const start = document.getElementById("period-start").value;
  const end = document.getElementById("period-end").value;
  const feedback = document.getElementById("period-feedback");

  if (!start || !end) {
    feedback.textContent =
      "Please choose both a start date and an end date.";
    return;
  }

  if (end < start) {
    feedback.textContent =
      "End date must be the same as or later than the start date.";
    return;
  }

  recordedPeriods.push({ start, end });

  recordedPeriods.sort((a, b) => {
    return a.start.localeCompare(b.start);
  });

  savePeriods();

  feedback.textContent = "Period dates saved in this browser.";

  document.getElementById("period-start").value = "";
  document.getElementById("period-end").value = "";
});


/* =====================================
   12. INITIALIZE CALENDAR
===================================== */

renderCalendar();
renderPeriodList();


/* =====================================
   13. TODAY LABEL
===================================== */

document.getElementById("today-label").textContent =
  new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).toUpperCase();


/* =====================================
   14. PWA SERVICE WORKER
===================================== */

if (
  "serviceWorker" in navigator &&
  location.protocol.startsWith("http")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .catch(error => {
        console.warn("Service worker registration failed:", error);
      });
  });
}
