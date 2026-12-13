export type DashboardDj = {
  id: string;
  artist_name: string;
  full_name: string;
  genre: string | null;
  avatar_url: string | null;
};

export type DashboardArtist = {
  id: string;
  artist_name: string;
  genre: string;
  artist_user_id: string | null;
  avatar_url: string | null;
};

export type DashboardTask = {
  id: string;
  title: string;
  date: string;
  status: string;
  category: string | null;
};

export type DashboardNotification = {
  id: string;
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
};

export type DashboardEvent = {
  id: string;
  event_name: string;
  event_date: string;
  event_time: string | null;
  location: string | null;
  dj_id: string | null;
};

export type DashboardPayment = {
  id: string;
  event_name: string;
  event_date: string;
  cache_value: number | null;
  payment_status: string | null;
};

export type WelcomePhrase = { id: string; frases: string | null };

export type DashboardResponse = {
  data: {
    djs: DashboardDj[];
    artists: DashboardArtist[];
    tasks: DashboardTask[];
    events: DashboardEvent[];
    notifications: DashboardNotification[];
    payments: DashboardPayment[];
    paymentCount: number;
    eventCount: number;
    welcomePhrases: WelcomePhrase[];
  };
};

export type DashboardMember = {
  id: string;
  name: string;
  avatarUrl: string | null;
};

export type CalendarCell = {
  key: string;
  day: number | null;
  dateKey: string | null;
  isToday: boolean;
};

export function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function getDjName(dj: DashboardDj) {
  return dj.artist_name || dj.full_name;
}

export function isTaskOpen(status: string) {
  return !["completed", "complete", "done", "concluído", "concluido"].includes(
    status.trim().toLowerCase(),
  );
}

export function getPaymentStatus(status: string | null) {
  if (!status) return "Sem status";
  const labels: Record<string, string> = {
    pending: "Pendente",
    pendente: "Pendente",
    partial: "Parcial",
    overdue: "Atrasado",
  };
  return labels[status.toLowerCase()] || status;
}

export function getEventDateParts(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return {
    day: date.toLocaleDateString("pt-BR", { day: "2-digit" }),
    month: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase(),
  };
}

export function formatTaskDate(value: string) {
  const date = new Date(value);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (localDateKey(date) === localDateKey(today)) {
    return `Hoje, ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  }
  if (localDateKey(date) === localDateKey(tomorrow)) {
    return `Amanhã, ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  }
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

export function buildMonthCalendar(reference: Date) {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const startWeekday = firstDayOfMonth.getDay();
  const totalDays = lastDayOfMonth.getDate();
  const todayKey = localDateKey(reference);
  const cells: CalendarCell[] = [];

  for (let index = 0; index < startWeekday; index += 1) {
    cells.push({ key: `empty-start-${index}`, day: null, dateKey: null, isToday: false });
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const cellDate = new Date(year, month, day);
    const dateKey = localDateKey(cellDate);
    cells.push({ key: dateKey, day, dateKey, isToday: dateKey === todayKey });
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  for (let index = 0; index < trailing; index += 1) {
    cells.push({ key: `empty-end-${index}`, day: null, dateKey: null, isToday: false });
  }

  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(reference);

  return { monthLabel, cells };
}
