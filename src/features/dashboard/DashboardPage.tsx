import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Disc3,
  Headphones,
  Loader2,
  MapPin,
  Plus,
  Send,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  AgendaFeaturedCompositeCard,
  DashboardHeader,
  ProfileAvatar,
  TopSummaryCard,
} from "./components/DashboardWidgets";
import { formatTaskDate, getDjName, getEventDateParts, localDateKey } from "./lib/model";
import { useDashboard } from "./hooks/useDashboard";

export default function DashboardPage() {
  const {
    djs,
    artists,
    tasks,
    events,
    notifications,
    notificationsLoading,
    notificationsError,
    payments,
    paymentCount,
    eventCount,
    welcomePhrase,
    welcomePhraseError,
    isLoading,
    isSigningOut,
    loadError,
    assistantPrompt,
    setAssistantPrompt,
    assistantAnswer,
    setAssistantAnswer,
    showAllPayments,
    setShowAllPayments,
    greeting,
    greetingName,
    dateLabel,
    timeLabel,
    tasksDueToday,
    pendingCommitments,
    todayKey,
    monthLabel,
    calendarCells,
    eventsByDate,
    handleSignOut,
    answerAssistant,
  } = useDashboard();

  if (isLoading) {
    return (
      <div className="p-5 text-zinc-100 sm:p-8">
        <div
          role="status"
          className="unk-liquid-glass flex min-h-24 items-center gap-3 rounded-[28px] p-6"
        >
          <Loader2 className="h-5 w-5 animate-spin text-zinc-200" />
          <span className="text-sm text-zinc-300">Carregando dados do workspace...</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-5 text-zinc-100 sm:p-8">
        <div
          role="alert"
          className="unk-liquid-glass mx-auto flex max-w-2xl items-center gap-3 rounded-[28px] p-6 text-sm text-zinc-200"
        >
          <Clock3 className="h-5 w-5 shrink-0 text-rose-400" />
          <span>{loadError}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full overflow-x-hidden bg-transparent p-3 text-zinc-100">
      <div className="mx-auto flex min-h-[calc(100vh-24px)] max-w-[1440px] flex-col gap-3 rounded-[32px] border border-white/[0.05] bg-[#0a0a0b] p-3">
        <DashboardHeader
          greeting={greeting}
          greetingName={greetingName}
          welcomePhrase={welcomePhrase}
          welcomePhraseError={welcomePhraseError}
          dateLabel={dateLabel}
          timeLabel={timeLabel}
          notifications={notifications}
          notificationsLoading={notificationsLoading}
          notificationsError={notificationsError}
          isSigningOut={isSigningOut}
          onSignOut={() => void handleSignOut()}
        />

        {/* LINHA 1: 3 cards superiores Liquid Glass com recorte inferior direito */}
        <section aria-label="Resumo do workspace" className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <TopSummaryCard
            gradientId="liquid-card-djs"
            icon={<Headphones className="h-4 w-4 text-zinc-100" />}
            badgeText={`${djs.length} DJS`}
            eyebrow="CASTING ATIVO"
            title="DJs no casting"
            subtitle={
              djs.length ? djs.slice(0, 2).map(getDjName).join(" · ") : "Nenhum DJ cadastrado"
            }
            actionLabel="Detalhes"
            actionTo="/djs"
            members={djs.map((dj) => ({
              id: dj.id,
              name: getDjName(dj),
              avatarUrl: dj.avatar_url,
            }))}
            memberTo={(id) => {
              const member = djs.find((dj) => dj.id === id)!;
              return (
                <Link
                  key={id}
                  to="/djs/$djId"
                  params={{ djId: id }}
                  title={`Abrir perfil de ${getDjName(member)}`}
                  aria-label={`Abrir perfil de ${getDjName(member)}`}
                  className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <ProfileAvatar
                    member={{ id, name: getDjName(member), avatarUrl: member.avatar_url }}
                  />
                </Link>
              );
            }}
          />

          <TopSummaryCard
            gradientId="liquid-card-artists"
            icon={<Disc3 className="h-4 w-4 text-zinc-100" />}
            badgeText={`${artists.length} ARTISTAS`}
            eyebrow="DESENVOLVIMENTO"
            title="Artistas acompanhados"
            subtitle={
              artists.length
                ? artists
                    .slice(0, 2)
                    .map((artist) => artist.artist_name)
                    .join(" · ")
                : "Nenhum artista acompanhado"
            }
            actionLabel="Detalhes"
            actionTo="/admin/artistas"
            members={artists.map((artist) => ({
              id: artist.id,
              name: artist.artist_name,
              avatarUrl: artist.avatar_url,
            }))}
            memberTo={(id) => {
              const artist = artists.find((item) => item.id === id)!;
              return (
                <Link
                  key={id}
                  to="/admin/artistas/$intakeId"
                  params={{ intakeId: id }}
                  title={`Abrir perfil de ${artist.artist_name}`}
                  aria-label={`Abrir perfil de ${artist.artist_name}`}
                  className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <ProfileAvatar
                    member={{ id, name: artist.artist_name, avatarUrl: artist.avatar_url }}
                  />
                </Link>
              );
            }}
          />

          <TopSummaryCard
            gradientId="liquid-card-payments"
            icon={<Wallet className="h-4 w-4 text-zinc-100" />}
            badgeText={`${paymentCount} PENDÊNCIAS`}
            eyebrow="FINANCEIRO"
            title="Pendências financeiras"
            subtitle={
              paymentCount > 0
                ? `${paymentCount} evento(s) aguardando quitação`
                : "Tudo em dia no financeiro"
            }
            actionLabel={showAllPayments ? "Resumir" : "Detalhes"}
            onAction={() => setShowAllPayments((prev) => !prev)}
            paymentItems={payments}
            showAllPayments={showAllPayments}
          />
        </section>

        {/* LINHA 2: 2/3 Agenda & Pendências de compromissos + 1/3 Calendário de eventos */}
        <main className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {/* Card maior em destaque: Minha Agenda & Pendências de tarefas/compromissos */}
          <AgendaFeaturedCompositeCard
            className="lg:col-span-2"
            mainContent={
              <div className="flex h-full flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">
                      COMPROMISSOS &amp; TAREFAS
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                      Minha agenda &amp; pendências
                    </h2>
                  </div>

                  <Link
                    to="/agenda"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-zinc-100 backdrop-blur-md transition hover:bg-white/[0.12]"
                  >
                    Abrir agenda
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {/* Coluna 1: Compromissos de hoje */}
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                      Hoje · {tasksDueToday.length}
                    </p>
                    {tasksDueToday.slice(0, 4).map((task) => (
                      <div
                        key={task.id}
                        className="unk-liquid-tile flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Clock3 className="h-4 w-4 shrink-0 text-sky-300" />
                          <span className="truncate text-xs font-medium text-white">
                            {task.title}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                          {formatTaskDate(task.date)}
                        </span>
                      </div>
                    ))}
                    {tasksDueToday.length === 0 && (
                      <div className="unk-liquid-tile flex min-h-[126px] flex-col items-center justify-center rounded-2xl border-dashed px-4 text-center">
                        <CheckCircle2 className="mb-2 h-5 w-5 text-emerald-400" />
                        <strong className="text-xs font-semibold text-white">Dia livre</strong>
                        <span className="mt-1 text-[11px] text-zinc-400">
                          Nenhum compromisso vence hoje.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Coluna 2: Pendências (atrasadas e próximos compromissos a fazer) */}
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                      Pendências a fazer · {pendingCommitments.length}
                    </p>
                    {pendingCommitments.slice(0, 4).map((task) => {
                      const isOverdue = localDateKey(new Date(task.date)) < todayKey;
                      return (
                        <div
                          key={task.id}
                          className="unk-liquid-tile flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                isOverdue ? "bg-rose-400" : "bg-amber-300"
                              }`}
                            />
                            <span className="truncate text-xs text-zinc-100">{task.title}</span>
                          </div>
                          <span
                            className={`shrink-0 text-[10px] font-semibold ${
                              isOverdue ? "text-rose-300" : "text-zinc-400"
                            }`}
                          >
                            {formatTaskDate(task.date)}
                          </span>
                        </div>
                      );
                    })}
                    {pendingCommitments.length === 0 && (
                      <div className="unk-liquid-tile flex min-h-[126px] items-center justify-center rounded-2xl border-dashed px-4 text-center text-xs text-zinc-400">
                        Nenhuma pendência de compromisso registrada.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            }
            aiChatContent={
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white">
                      <Sparkles className="h-3 w-3 text-lime-300" />
                      Assistente UNK
                    </span>
                    <div className="hidden flex-wrap gap-1 xl:flex">
                      {["Resuma meu dia", "O que atrasou?", "Prioridades"].map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => answerAssistant(suggestion)}
                          className="rounded-full bg-zinc-900/10 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-700 transition hover:bg-zinc-900 hover:text-white"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] font-bold text-zinc-600">
                    {tasks.length} abertas
                  </span>
                </div>

                {assistantAnswer ? (
                  <div
                    role="status"
                    className="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/10 px-3 py-1.5 text-[11px] font-medium leading-snug text-zinc-900"
                  >
                    <p className="line-clamp-2">{assistantAnswer}</p>
                    <button
                      type="button"
                      aria-label="Nova pergunta"
                      onClick={() => setAssistantAnswer("")}
                      className="shrink-0 rounded-full p-1 text-zinc-600 hover:bg-zinc-900/15 hover:text-zinc-950"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <input
                    value={assistantPrompt}
                    onChange={(event) => setAssistantPrompt(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        answerAssistant(assistantPrompt);
                      }
                    }}
                    aria-label="Pergunte à IA sobre sua agenda"
                    placeholder="Pergunte sobre seus compromissos, pendências ou eventos..."
                    className="w-full rounded-xl border border-zinc-900/15 bg-white/80 px-3 py-1.5 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-zinc-900/40 focus:outline-none"
                  />
                )}
              </>
            }
            rightVerticalPill={
              <>
                <button
                  type="button"
                  title="Enviar pergunta para a IA"
                  aria-label="Enviar pergunta para a IA"
                  onClick={() => answerAssistant(assistantPrompt || "Resuma meu dia")}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-white shadow-sm transition hover:scale-105"
                >
                  <Send className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  title="Ver prioridades"
                  aria-label="Ver prioridades"
                  onClick={() => answerAssistant("Prioridades")}
                  className="text-zinc-700 transition hover:scale-110 hover:text-zinc-950"
                >
                  <Sparkles className="h-4 w-4" />
                </button>

                <Link
                  to="/agenda"
                  title="Abrir agenda completa"
                  aria-label="Abrir agenda completa"
                  className="text-zinc-700 transition hover:scale-110 hover:text-zinc-950"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </>
            }
          />

          {/* Card direito: Agenda de eventos + Calendário */}
          <section className="relative flex min-h-[430px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.06] bg-[linear-gradient(150deg,#1d1d20,#0f0f11)] p-5 lg:col-span-1 lg:min-h-[450px]">
            {/* Botão circular + no canto superior direito */}
            <Link
              to="/agenda"
              title="Abrir agenda de eventos"
              aria-label="Abrir agenda de eventos"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 shadow-lg transition hover:scale-105 hover:bg-white"
            >
              <Plus className="h-5 w-5" strokeWidth={2.4} />
            </Link>

            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                CALENDÁRIO · {monthLabel.toUpperCase()}
              </p>
              <h2 className="mt-1 pr-12 text-lg font-extrabold tracking-tight text-white">
                Agenda de eventos
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                {eventCount} {eventCount === 1 ? "evento futuro" : "eventos futuros"}
              </p>

              {/* Grade compacta de calendário mensal */}
              <div className="unk-liquid-tile mt-4 rounded-2xl p-3">
                <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px] font-bold uppercase text-zinc-500">
                  {["D", "S", "T", "Q", "Q", "S", "S"].map((weekday, idx) => (
                    <span key={`${weekday}-${idx}`}>{weekday}</span>
                  ))}
                </div>
                <div className="mt-1.5 grid grid-cols-7 gap-1 text-center">
                  {calendarCells.map((cell) => {
                    if (!cell.day || !cell.dateKey) {
                      return <span key={cell.key} className="h-7" />;
                    }
                    const dayEvents = eventsByDate.get(cell.dateKey) ?? [];
                    const hasEvents = dayEvents.length > 0;
                    const tooltip = hasEvents
                      ? dayEvents.map((ev) => ev.event_name).join(" · ")
                      : undefined;

                    return (
                      <Link
                        key={cell.key}
                        to="/agenda"
                        title={tooltip}
                        className={`relative flex h-7 items-center justify-center rounded-lg text-[11px] font-medium transition ${
                          cell.isToday
                            ? "bg-zinc-100 font-bold text-zinc-950 shadow-sm"
                            : hasEvents
                              ? "border border-white/20 bg-white/[0.10] font-semibold text-white hover:bg-white/[0.18]"
                              : "text-zinc-300 hover:bg-white/[0.06]"
                        }`}
                      >
                        {cell.day}
                        {hasEvents && (
                          <span
                            className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                              cell.isToday ? "bg-zinc-950" : "bg-amber-300"
                            }`}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Rodapé: Próximos eventos + leque de 3 mini-cards */}
            <div className="relative mt-4 flex items-end justify-between pt-2">
              <div className="min-w-0 pr-2">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                  PRÓXIMOS EVENTOS
                </p>
                <p className="mt-1 truncate text-xs font-bold text-white">
                  {events[0]?.event_name || "Sem eventos próximos"}
                </p>
                {events[0]?.location && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-zinc-400">
                    <MapPin className="h-3 w-3 shrink-0 text-zinc-400" />
                    <span className="truncate">{events[0].location}</span>
                  </p>
                )}
                <div className="mt-2 flex items-center -space-x-2">
                  {djs.slice(0, 3).map((dj) => (
                    <Link
                      key={dj.id}
                      to="/djs/$djId"
                      params={{ djId: dj.id }}
                      title={`Abrir perfil de ${getDjName(dj)}`}
                      aria-label={`Abrir perfil de ${getDjName(dj)}`}
                      className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <ProfileAvatar
                        size="sm"
                        member={{
                          id: dj.id,
                          name: getDjName(dj),
                          avatarUrl: dj.avatar_url,
                        }}
                      />
                    </Link>
                  ))}
                </div>
              </div>

              <Link
                to="/agenda"
                aria-label="Abrir agenda completa de eventos"
                className="relative h-24 w-36 shrink-0 text-left transition hover:scale-105"
              >
                {(events.length > 0
                  ? events
                  : [
                      {
                        id: "placeholder-1",
                        event_name: "Agenda vazia",
                        event_date: todayKey,
                        event_time: null,
                        location: "Cadastrar evento",
                        dj_id: null,
                      },
                    ]
                )
                  .slice(0, 3)
                  .map((ev, index, arr) => {
                    const slot = 3 - arr.length + index;
                    const rotations = [-18, -9, 2];
                    const offsets = ["bottom-2 right-10", "bottom-1 right-5", "-bottom-1 right-0"];
                    return (
                      <div
                        key={ev.id}
                        style={{ transform: `rotate(${rotations[slot]}deg)`, zIndex: index + 1 }}
                        className={`unk-liquid-glass absolute ${offsets[slot]} flex h-24 w-24 flex-col justify-between rounded-2xl p-2.5`}
                      >
                        <CalendarDays className="h-3.5 w-3.5 text-zinc-200" />
                        <div>
                          <p className="line-clamp-2 text-[10px] font-bold leading-tight text-white">
                            {ev.event_name}
                          </p>
                          <p className="mt-0.5 truncate text-[9px] text-zinc-400">
                            {getEventDateParts(ev.event_date).day}{" "}
                            {getEventDateParts(ev.event_date).month}
                          </p>
                        </div>
                      </div>
                    );
                  })}
              </Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
