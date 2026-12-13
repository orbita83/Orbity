import { useState } from "react";
import { Animated, type GestureResponderEvent, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Category } from "@/model/entities/category";
import type { RoutineListItem, RoutinesActions, RoutinesState } from "../viewmodel/useRoutinesViewModel";
import { CheckCircle } from "./components/CheckCircle";
import { DeleteConfirmSheet } from "./components/DeleteConfirmSheet";
import { ContextualActionBar, ContextualHeader } from "./components/ContextualActionBar";
import { IconTile } from "./components/IconTile";
import { EmptyOrbitState } from "./components/EmptyOrbitState";
import { ExtendedFab } from "./components/ExtendedFab";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { OptionsMenu, type OptionsMenuAnchor } from "./components/OptionsMenu";
import { PrimaryButton } from "./components/PrimaryButton";
import { SkeletonCards } from "./components/SkeletonCards";
import { Snackbar } from "./components/Snackbar";
import {
  getRoutineIconSymbol,
  ROUTINES_COPY,
  formatDays,
  formatInactiveRoutineNotice,
  formatRoutineReturn,
  formatRoutinesCopy,
  taskCountLabel,
  taskProgressLabel,
} from "./routinesCopy";
import { getRoutineIconHue } from "./categoryCopy";
import { cosmicBorders, cosmicColors, cosmicGradients, themes } from "./theme/tokens";
import { CosmicSky } from "./components/CosmicSky";
import { GradientSurface } from "./components/GradientSurface";
import { SelectedCardSurface } from "./components/SelectedCardSurface";
import { SelectionMark } from "./components/SelectionMark";
import { StrikeText } from "./components/StrikeText";
import { useHoldFill } from "./useHoldFill";

const theme = themes.cosmic;

export type RoutinesScreenContentProps = Omit<RoutinesState, "inactiveNotice" | "deletedRoutinesNotice"> &
  Partial<Pick<RoutinesState, "inactiveNotice" | "deletedRoutinesNotice">> &
  Omit<RoutinesActions, "handleCreateRoutine" | "handleOpenRoutine" | "handleEditRoutine" | "dismissInactiveNotice"> &
  Partial<Pick<RoutinesActions, "dismissInactiveNotice">> & {
    onCreateRoutine: () => void;
    onOpenRoutine: (id: string) => void;
    /** "•••" → Editar. */
    onEditRoutine?: (id: string) => void;
  };

// ODS 1.3: o resumo ao lado de "Hoje" sai; o CheckCircle de cada card já mostra o que foi feito
// e o progresso do dia fica no painel da Tela Inicial.

type RoutineCardProps = {
  routine: RoutineListItem;
  categories?: readonly Category[];
  onOpen: () => void;
  onToggle: () => void;
  /** Toque longo: abre a seleção múltipla (protótipo 3.5). */
  onLongPress: () => void;
  /** "•••": abre o menu de opções da rotina (menu-opcoes.md). */
  onOptions: (anchor: OptionsMenuAnchor | null) => void;
  selectionMode: boolean;
  selected: boolean;
  /** Muda a cada mudança na seleção; a marca preenchida pula quando ele muda (ODS 1.4). */
  selectionKey: string;
  onToggleSelected: () => void;
};

/** Área do "•••" na janela, a partir do ponto tocado (o alvo tem 48 dp). */
const anchorOf = (event?: GestureResponderEvent): OptionsMenuAnchor | null => {
  const native = event?.nativeEvent;
  if (!native || typeof native.pageX !== "number") return null;
  const half = theme.target.minSize / 2;
  return { x: native.pageX - half, y: native.pageY - half, width: theme.target.minSize, height: theme.target.minSize };
};

/**
 * Card da rotina (protótipo 3 e 3.5): abrir pelo card e concluir o dia pelo círculo, em toques separados;
 * o toque longo seleciona e o "•••" abre Editar e Excluir. Fora dos dias da rotina, o círculo fica
 * desabilitado e o motivo aparece em texto (rotinas.md, R6).
 */
const RoutineCard = ({
  routine,
  categories,
  onOpen,
  onToggle,
  onLongPress,
  onOptions,
  selectionMode,
  selected,
  selectionKey,
  onToggleSelected,
}: RoutineCardProps) => {
  const hold = useHoldFill();
  const tasksSummary =
    routine.activeToday && routine.taskCount > 0
      ? taskProgressLabel(routine.completedTaskCount, routine.taskCount)
      : taskCountLabel(routine.taskCount);
  const detail = `${tasksSummary} · ${formatDays(routine.days)}`;
  const inactive = !routine.activeToday;
  const returnText =
    inactive || (routine.doneToday && routine.nextActiveDay !== undefined)
      ? formatRoutineReturn(routine.nextActiveDay)
      : null;
  const openDetail = returnText ? `${detail}, ${returnText}` : detail;
  const body = (
    <>
      <IconTile icon={getRoutineIconSymbol(routine.icon, categories)} hue={getRoutineIconHue(routine.icon, categories)} />
      <View style={styles.cardText}>
        <StrikeText
          text={routine.title}
          struck={routine.doneToday}
          style={[styles.cardTitle, routine.doneToday && styles.done]}
        />
        <Text allowFontScaling style={styles.muted}>
          {detail}
        </Text>
        {returnText ? (
          <Text allowFontScaling style={styles.muted}>
            {returnText}
          </Text>
        ) : null}
      </View>
    </>
  );

  if (selectionMode) {
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={formatRoutinesCopy("selection.item", { name: routine.title })}
        accessibilityState={{ checked: selected }}
        aria-checked={selected}
        onPress={onToggleSelected}
        style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && styles.pressed]}
      >
        <SelectedCardSurface selected={selected} />
        <SelectionMark selected={selected} popKey={selectionKey} />
        <View style={styles.cardMain}>{body}</View>
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, hold.holding && styles.cardHolding]} onLayout={hold.onLayout}>
      <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
      {hold.ready ? (
        <Animated.View pointerEvents="none" style={[styles.holdFill, { transform: [{ translateX: hold.translateX }] }]}>
          <GradientSurface from={cosmicGradients.hold[0]} to={cosmicGradients.hold[1]} horizontal translucent />
        </Animated.View>
      ) : null}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={formatRoutinesCopy("card.open", { name: routine.title, detail: openDetail })}
        accessibilityHint={ROUTINES_COPY["card.hint"]}
        onPress={onOpen}
        onLongPress={() => {
          // A seleção troca o card de forma antes de o dedo soltar: o preenchimento zera aqui.
          hold.reset();
          onLongPress();
        }}
        onPressIn={hold.start}
        onPressOut={hold.end}
        delayLongPress={theme.motion.durationHold}
        style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
      >
        {body}
      </Pressable>
      <CheckCircle
        checked={routine.doneToday}
        onToggle={onToggle}
        inactive={inactive}
        accessibilityLabel={formatRoutinesCopy(routine.doneToday ? "card.uncomplete" : "card.complete", { name: routine.title })}
        accessibilityHint={inactive ? ROUTINES_COPY["inactive.hint"] : undefined}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={formatRoutinesCopy("card.options", { name: routine.title })}
        accessibilityHint={ROUTINES_COPY["card.options.hint"]}
        onPress={(event?: GestureResponderEvent) => onOptions(anchorOf(event))}
        style={({ pressed }) => [styles.optionsButton, pressed && styles.pressed]}
      >
        <MaterialSymbol name="more_horiz" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
      </Pressable>
    </View>
  );
};

/** Lista de Rotinas (protótipo 3 e 3.4), só de apresentação: estado e ações chegam por props. */
export const RoutinesScreenContent = ({
  visibleRoutines,
  totalCount,
  doneTodayCount,
  query,
  lastDeleted,
  deletedRoutinesNotice,
  inactiveNotice = null,
  categories,
  loading,
  errorKey,
  setQuery,
  reload,
  toggleDoneToday,
  undoDelete,
  selectionMode,
  selectedIds,
  pendingDelete,
  startSelection,
  toggleSelected,
  cancelSelection,
  allSelected,
  toggleSelectAll,
  requestDelete,
  cancelDelete,
  confirmDelete,
  onCreateRoutine,
  onOpenRoutine,
  onEditRoutine,
}: RoutinesScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const [searchFocused, setSearchFocused] = useState(false);
  const searching = query.trim() !== "";
  const selectedCount = selectedIds.length;
  // Menu do "•••" (menu-opcoes.md): uma rotina por vez; a âncora é só posição na tela.
  const [menu, setMenu] = useState<{ id: string; anchor: OptionsMenuAnchor | null } | null>(null);
  const menuRoutine = menu ? visibleRoutines.find((routine) => routine.id === menu.id) : undefined;
  const deleteCount = pendingDelete?.ids.length ?? 0;
  // Muda a cada mudança na seleção: o número e as marcas preenchidas pulam (motion.selection.pop).
  const selectionKey = selectedIds.join(",");
  const deleteTasks = pendingDelete?.taskCount ?? 0;
  const [fabHeight, setFabHeight] = useState(0);
  // Com o botão flutuante à vista, os avisos ficam acima dele.
  const noticeBottom = theme.space.md + (selectionMode ? 0 : fabHeight + theme.space.sm);
  const deletedNotice = deletedRoutinesNotice ?? (lastDeleted ? { count: 1, title: lastDeleted.title } : null);

  return (
    <View style={styles.screen}>
      <CosmicSky />
      {selectionMode ? (
        <ContextualHeader
          count={selectedCount}
          countWord={selectedCount === 1 ? ROUTINES_COPY["selection.word.one"] : ROUTINES_COPY["selection.word.other"]}
          toggleAllLabel={allSelected ? ROUTINES_COPY["selection.clear"] : ROUTINES_COPY["selection.selectAll"]}
          onToggleAll={toggleSelectAll}
          onCancel={cancelSelection}
          popKey={selectionKey}
        />
      ) : null}
      <ScrollView
        style={styles.scroll}
        // Com o teclado da busca aberto, o primeiro toque já abre ou conclui a rotina (#468).
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: selectionMode ? theme.space.sm : insets.top + theme.primitive["space-32"],
            // #460: espaço no fim para o último card não ficar atrás do botão flutuante (ou do dock da seleção).
            paddingBottom: theme.size.dockClearance + (selectionMode ? insets.bottom : 0),
            paddingLeft: theme.space.md + insets.left,
            paddingRight: theme.space.md + insets.right,
          },
        ]}
      >
        {selectionMode ? null : (
          <>
        <View style={styles.heading}>
          <Text accessibilityRole="header" allowFontScaling style={styles.title}>
            {ROUTINES_COPY.title}
          </Text>
          <Text allowFontScaling style={styles.muted}>
            {ROUTINES_COPY.subtitle}
          </Text>
        </View>

        <View accessibilityRole="search" style={[styles.search, searchFocused && styles.searchFocused]}>
          <MaterialSymbol name="search" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
          <TextInput
            accessibilityLabel={ROUTINES_COPY.search}
            allowFontScaling
            value={query}
            onChangeText={setQuery}
            placeholder={ROUTINES_COPY.search}
            placeholderTextColor={cosmicColors.inactive}
            returnKeyType="search"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            style={styles.searchInput}
          />
        </View>
          </>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text accessibilityRole="header" allowFontScaling style={styles.sectionTitle}>
              {ROUTINES_COPY.today}
            </Text>
          </View>
          {errorKey ? (
            <View style={styles.errorCard}>
              <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorHeader}>
                <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
                <Text allowFontScaling style={styles.errorText}>
                  {ROUTINES_COPY[errorKey]}
                </Text>
              </View>
              {/* O botão só relê a lista: numa falha ao salvar, ele prometeria repetir a gravação. */}
              {errorKey === "error.load" ? (
                <PrimaryButton theme={theme} label={ROUTINES_COPY["error.retry"]} onPress={() => void reload()} />
              ) : null}
            </View>
          ) : null}
          {loading && visibleRoutines.length === 0 ? <SkeletonCards accessibilityLabel={ROUTINES_COPY.loading} /> : null}
          {visibleRoutines.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              categories={categories}
              onOpen={() => onOpenRoutine(routine.id)}
              onToggle={() => toggleDoneToday(routine.id)}
              onLongPress={() => startSelection(routine.id)}
              onOptions={(anchor) => setMenu({ id: routine.id, anchor })}
              selectionMode={selectionMode}
              selected={selectedIds.includes(routine.id)}
              selectionKey={selectionKey}
              onToggleSelected={() => toggleSelected(routine.id)}
            />
          ))}
          {/* Numa falha de leitura não se sabe se há rotinas: o planeta de lista vazia não aparece (#468). */}
          {visibleRoutines.length === 0 && !loading && !errorKey ? (
            <EmptyOrbitState
              title={searching ? ROUTINES_COPY["noResults.title"] : ROUTINES_COPY["empty.title"]}
              message={searching ? ROUTINES_COPY["noResults.message"] : ROUTINES_COPY["empty.message"]}
            />
          ) : null}
        </View>
      </ScrollView>

      {selectionMode ? null : (
        <ExtendedFab
          theme={theme}
          testID="routines-new-fab"
          label={ROUTINES_COPY.new}
          icon={<MaterialSymbol name="add" color={theme.button.label} size={theme.navbar.iconSize} />}
          onPress={onCreateRoutine}
          onLayout={(event) => setFabHeight(event.nativeEvent.layout.height)}
        />
      )}

      {selectionMode ? (
        <ContextualActionBar
          accessibilityLabel={ROUTINES_COPY["selection.actions"]}
          actions={[
            {
              id: "delete",
              label: ROUTINES_COPY["selection.deleteLabel"],
              accessibilityLabel:
                selectedCount === 1 ? ROUTINES_COPY["selection.delete.one"] : formatRoutinesCopy("selection.delete.other", { n: selectedCount }),
              icon: "delete_outline",
              variant: "destructive",
              badge: selectedCount,
              onPress: () => requestDelete(),
              disabled: selectedCount === 0,
            },
          ]}
        />
      ) : null}

      <OptionsMenu
        visible={menuRoutine !== undefined}
        anchor={menu?.anchor ?? null}
        accessibilityLabel={menuRoutine ? formatRoutinesCopy("card.options", { name: menuRoutine.title }) : ""}
        onClose={() => setMenu(null)}
        items={
          menuRoutine
            ? [
                { id: "edit", label: ROUTINES_COPY["menu.edit"], icon: "edit", onPress: () => onEditRoutine?.(menuRoutine.id) },
                {
                  id: "delete",
                  label: ROUTINES_COPY["menu.delete"],
                  icon: "delete_outline",
                  destructive: true,
                  onPress: () => requestDelete([menuRoutine.id]),
                },
              ]
            : []
        }
      />

      <DeleteConfirmSheet
        visible={pendingDelete !== null}
        title={deleteCount === 1 ? ROUTINES_COPY["sheet.title.one"] : formatRoutinesCopy("delete.title.many", { n: deleteCount })}
        message={
          deleteTasks === 0
            ? ROUTINES_COPY["sheet.message.none"]
            : deleteTasks === 1
              ? ROUTINES_COPY["sheet.message.one"]
              : formatRoutinesCopy("sheet.message.other", { n: deleteTasks })
        }
        items={(pendingDelete?.items ?? []).map((routine) => ({
          key: routine.id,
          title: routine.title,
          detail: taskCountLabel(routine.taskCount),
          icon: getRoutineIconSymbol(routine.icon, categories),
          hue: getRoutineIconHue(routine.icon, categories),
        }))}
        moreLabel={deleteCount - 3 === 1 ? ROUTINES_COPY["sheet.more.one"] : formatRoutinesCopy("sheet.more.other", { n: deleteCount - 3 })}
        itemsLabel={ROUTINES_COPY["sheet.items"]}
        cancelLabel={ROUTINES_COPY["sheet.cancel"]}
        confirmLabel={ROUTINES_COPY["sheet.confirm"]}
        onCancel={cancelDelete}
        onConfirm={confirmDelete}
      />

      {deletedNotice ? (
        <View
          style={[
            styles.snackbar,
            {
              bottom: noticeBottom,
              left: theme.space.md + insets.left,
              right: theme.space.md + insets.right,
            },
          ]}
        >
          <Snackbar
            message={
              deletedNotice.count === 1 && deletedNotice.title
                ? formatRoutinesCopy("deleted.message", { name: deletedNotice.title })
                : formatRoutinesCopy("undo.deletedMany", { count: deletedNotice.count })
            }
            actionLabel={ROUTINES_COPY["deleted.undo"]}
            onAction={undoDelete}
          />
        </View>
      ) : inactiveNotice ? (
        <View
          style={[
            styles.snackbar,
            {
              bottom: noticeBottom,
              left: theme.space.md + insets.left,
              right: theme.space.md + insets.right,
            },
          ]}
        >
          <Snackbar
            icon="calendar_today"
            message={formatInactiveRoutineNotice(inactiveNotice.days, inactiveNotice.nextActiveDay)}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { flex: 1 },
  content: { gap: theme.space.md, paddingHorizontal: theme.space.md },
  heading: { gap: theme.primitive["space-4"] },
  title: { ...theme.font.title, color: theme.color["on-surface"] },
  muted: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  centered: { textAlign: "center" },
  search: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.navbar.bg,
  },
  searchFocused: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.focus },
  searchInput: { ...theme.font.body, flex: 1, minWidth: 0, minHeight: theme.target.minSize, color: theme.color["on-surface"] },
  section: { gap: theme.space.sm },
  sectionHeading: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: theme.space.sm },
  sectionTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    padding: theme.space.sm,
    paddingRight: theme.primitive["space-4"],
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: cosmicColors.card,
    overflow: "hidden",
  },
  cardSelected: { borderColor: theme.color.action, borderWidth: theme.focus.ringWidth },
  cardHolding: { borderColor: theme.color.action },
  holdFill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  optionsButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: theme.target.minSize,
    minWidth: theme.target.minSize,
    borderRadius: theme.radius.md,
  },
  cardMain: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: theme.space.md, borderRadius: theme.radius.md },
  cardText: { flex: 1, minWidth: 0 },
  cardTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  done: { color: theme.color["on-surface-variant"] },
  pressed: { opacity: theme.motion.opacityPressed },
  snackbar: { position: "absolute", left: theme.space.md, right: theme.space.md },
  // Cartão de erro igual ao de Tarefas: ícone em color.error e texto em color.on-surface (WCAG 1.4.1).
  errorCard: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  errorHeader: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  errorText: { ...theme.font.body, color: theme.color["on-surface"], flex: 1 },
});
