document.getElementById("file-upload").addEventListener("change", handleFileUpload);

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const data = JSON.parse(e.target.result);
      const calendarData = generateICS(data);
      downloadICS(calendarData);
    } catch (err) {
      alert("Invalid JSON file.");
      console.error(err);
    }
  };
  reader.readAsText(file);
}

function generateICS(timetable) {
  const dayMap = {
    "Monday": 1,
    "Tuesday": 2,
    "Wednesday": 3,
    "Thursday": 4,
    "Friday": 5,
    "Saturday": 6,
    "Sunday": 0,
  };

 
  const colorPalette = [
    { googleId: "1", cssName: "lavender" },
    { googleId: "2", cssName: "sage" },
    { googleId: "3", cssName: "purple" },
    { googleId: "4", cssName: "salmon" },
    { googleId: "5", cssName: "gold" },
    { googleId: "6", cssName: "orange" },
    { googleId: "7", cssName: "turquoise" },
    { googleId: "8", cssName: "gray" },
    { googleId: "9", cssName: "royalblue" },
    { googleId: "10", cssName: "seagreen" },
    { googleId: "11", cssName: "crimson" },
  ];

  
  const subjectColorMap = new Map();
  timetable.forEach((entry) => {
    const key = entry.courseName.trim();
    if (!subjectColorMap.has(key)) {
      const assigned = colorPalette[subjectColorMap.size % colorPalette.length];
      subjectColorMap.set(key, assigned);
    }
  });

  const pad = (n) => (n < 10 ? "0" + n : n);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const escapeICS = (str) =>
    str.replace(/\\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

  let ics = `BEGIN:VCALENDAR
VERSION:2.0
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:Timetable
X-WR-TIMEZONE:Asia/Kolkata
`;

  timetable.forEach((entry, index) => {
    const { day, startTime, endTime, courseName, block, room } = entry;
    const dow = dayMap[day];
    if (dow === undefined) return;

    const daysUntilNext = (dow - tomorrow.getDay() + 7) % 7;
    const eventDate = new Date(tomorrow);
    eventDate.setDate(tomorrow.getDate() + daysUntilNext);

    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);

    const start = new Date(eventDate);
    const end = new Date(eventDate);
    start.setHours(sh, sm, 0);
    end.setHours(eh, em, 0);

    const dtStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const uid = `class-${index}-${Date.now()}@utax-calendar`;

    const formatDate = (d) =>
      `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

    const location = escapeICS(`${block}, Room ${room}`);
    const summary = escapeICS(`[${entry.type}] ${courseName}`);
    const description = escapeICS(`${courseName} in ${block} Room ${room}`);
    const category = entry.type === "LAB" ? "Lab" : "Theory";
    const subjectColor = subjectColorMap.get(courseName.trim());

    ics += `BEGIN:VEVENT
UID:${uid}
DTSTAMP:${dtStamp}
DTSTART;TZID=Asia/Kolkata:${formatDate(start)}
DTEND;TZID=Asia/Kolkata:${formatDate(end)}
RRULE:FREQ=WEEKLY;UNTIL=20270419T182900Z
SUMMARY:${summary}
LOCATION:${location}
DESCRIPTION:${description}
CATEGORIES:${category}
COLOR:${subjectColor.cssName}
X-GOOGLE-CALENDAR-COLOR:${subjectColor.googleId}
BEGIN:VALARM
TRIGGER:-PT30M
ACTION:DISPLAY
DESCRIPTION:Reminder
END:VALARM
BEGIN:VALARM
TRIGGER:-PT15M
ACTION:DISPLAY
DESCRIPTION:Reminder
END:VALARM
END:VEVENT
`;
  });

  ics += `END:VCALENDAR`;
  return ics;
}

function downloadICS(content) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Timetable.ics";
  a.click();
  URL.revokeObjectURL(url);
}
