import type { ReactNode } from "react";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import type { PickersLocaleText } from "@mui/x-date-pickers/locales";
import "dayjs/locale/uz-latn";

const timeViews = {
  hours: "Soat",
  minutes: "Daqiqa",
  seconds: "Soniya",
  meridiem: "Kun qismi",
};

const localeText: PickersLocaleText = {
  previousMonth: "Oldingi oy",
  nextMonth: "Keyingi oy",
  calendarWeekNumberHeaderLabel: "Hafta raqami",
  calendarWeekNumberHeaderText: "Hafta",
  calendarWeekNumberAriaLabelText: (week) => `${week}-hafta`,
  calendarWeekNumberText: String,
  openPreviousView: "Oldingi ko‘rinish",
  openNextView: "Keyingi ko‘rinish",
  calendarViewSwitchingButtonAriaLabel: (view) =>
    view === "year" ? "Kun tanlashga o‘tish" : "Yil tanlashga o‘tish",
  start: "Boshlanish",
  end: "Tugash",
  startDate: "Boshlanish sanasi",
  startTime: "Boshlanish vaqti",
  endDate: "Tugash sanasi",
  endTime: "Tugash vaqti",
  cancelButtonLabel: "Bekor qilish",
  clearButtonLabel: "Tozalash",
  okButtonLabel: "Tasdiqlash",
  todayButtonLabel: "Bugun",
  nextStepButtonLabel: "Keyingi",
  datePickerToolbarTitle: "Sanani tanlang",
  timePickerToolbarTitle: "Vaqtni tanlang",
  dateTimePickerToolbarTitle: "Sana va vaqtni tanlang",
  dateRangePickerToolbarTitle: "Sanalar oralig‘ini tanlang",
  timeRangePickerToolbarTitle: "Vaqt oralig‘ini tanlang",
  clockLabelText: (view, time) =>
    `${timeViews[view]}ni tanlang${time ? ` · ${time}` : ""}`,
  hoursClockNumberText: (hours) => `${hours} soat`,
  minutesClockNumberText: (minutes) => `${minutes} daqiqa`,
  secondsClockNumberText: (seconds) => `${seconds} soniya`,
  selectViewText: (view) => `${timeViews[view]}ni tanlang`,
  openDatePickerDialogue: (date) => `Sanani tanlash${date ? ` · ${date}` : ""}`,
  openTimePickerDialogue: (time) => `Vaqtni tanlash${time ? ` · ${time}` : ""}`,
  openRangePickerDialogue: (range) => `Oraliqni tanlash${range ? ` · ${range}` : ""}`,
  fieldClearLabel: "Qiymatni tozalash",
  timeTableLabel: "Vaqtni tanlash",
  dateTableLabel: "Sanani tanlash",
  fieldYearPlaceholder: ({ digitAmount }) => "Y".repeat(digitAmount),
  fieldMonthPlaceholder: ({ contentType }) =>
    contentType === "letter" ? "Oy" : "MM",
  fieldDayPlaceholder: () => "DD",
  fieldWeekDayPlaceholder: () => "Kun",
  fieldHoursPlaceholder: () => "hh",
  fieldMinutesPlaceholder: () => "mm",
  fieldSecondsPlaceholder: () => "ss",
  fieldMeridiemPlaceholder: () => "aa",
  year: "Yil",
  month: "Oy",
  day: "Kun",
  weekDay: "Hafta kuni",
  hours: "Soat",
  minutes: "Daqiqa",
  seconds: "Soniya",
  meridiem: "Kun qismi",
  empty: "Bo‘sh",
};

export function DateLocalizationProvider({ children }: { children: ReactNode }) {
  return (
    <LocalizationProvider
      dateAdapter={AdapterDayjs}
      adapterLocale="uz-latn"
      localeText={localeText}
    >
      {children}
    </LocalizationProvider>
  );
}
