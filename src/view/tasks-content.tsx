import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TaskFilter, TasksActions, TasksState } from "../viewmodel/useTasksViewModel";
import { TaskCard } from "./components/TaskCard";
import { DeleteConfirmSheet } from "./components/DeleteConfirmSheet";
import { ContextualActionBar, ContextualHeader } from "./components/ContextualActionBar";
import { EmptyOrbitState } from "./components/EmptyOrbitState";
import { ExtendedFab } from "./components/ExtendedFab";
import { FilterChips, type FilterChipOption } from "./components/FilterChips";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { OptionsMenu, type OptionsMenuAnchor } from "./components/OptionsMenu";
import { PrimaryButton } from "./components/PrimaryButton";
import { SkeletonCards } from "./components/SkeletonCards";
import { Snackbar } from "./components/Snackbar";
import { resolveCategoryDisplay } from "./categoryCopy";
import { TASKS_COPY, formatTasksCopy } from "./tasksCopy";
import { CosmicSky } from "./components/CosmicSky";
import { themes } from "./theme/tokens";

const theme = themes.cosmic;

const FILTERS: readonly FilterChipOption<TaskFilter>[] = [
  { id: "all", label: TASKS_COPY["filter.all"] },
  { id: "pending", label: TASKS_COPY["filter.pending"] },
  { id: "completed", label: TASKS_COPY["filter.completed"] },
];

export type TasksScreenContentProps = Omit<TasksState, "deletedTasksNotice" | "completedTasks" | "completedExpanded"> &
  Omit<TasksActions, "handleCreateTask" | "handleEditTask" | "handleOpenTask" | "undoDelete" | "toggleCompletedGroup"> & {
    deletedTasksNotice?: TasksState["deletedTasksNotice"];
    /** Grupo "Concluídas (N)" no fim de "Todos" (#406). */
    completedTasks?: TasksState["completedTasks"];
    completedExpanded?: boolean;
    toggleCompletedGroup?: TasksActions["toggleCompletedGroup"];
    undoDelete?: TasksActions["undoDelete"];
    onCreateTask: () => void;
    onEditTask?: (id: string) => void;
    /** Toque no card: abre o detalhe da tarefa (protótipo 2.4). */
    onOpenTask?: (id: string) => void;
  };

// Estado vazio por filtro (ODS 1.3): sem registros, só pendentes ou só concluídas. Em "Todos" com só
// concluídas (no grupo recolhido), vale a mensagem de "em dia" das pendentes (#406).
const emptyCopyOf = (filter: TaskFilter, totalCount: number) => {
  if (filter === "all" && totalCount > 0) {
    return { title: TASKS_COPY["empty.pending.title"], message: TASKS_COPY["empty.pending.message"] };
  }
  if (totalCount === 0 || filter === "all") return { title: TASKS_COPY["empty.title"], message: TASKS_COPY["empty.message"] };
  return filter === "pending"
    ? { title: TASKS_COPY["empty.pending.title"], message: TASKS_COPY["empty.pending.message"] }
    : { title: TASKS_COPY["empty.completed.title"], message: TASKS_COPY["empty.completed.message"] };
};

const summaryOf = (pendingCount: number, totalCount: number) => {
  if (totalCount === 0) return TASKS_COPY["summary.empty"];
  if (pendingCount === 0) return TASKS_COPY["summary.allDone"];
  return pendingCount === 1 ? TASKS_COPY["summary.one"] : formatTasksCopy("summary.other", { n: pendingCount });
};

/**
 * Cabeçalho do grupo "Concluídas (N)" no fim de "Todos" (#406): fechado por padrão, abre e fecha a lista das
 * concluídas. Nada é apagado; o filtro "Concluídas" continua mostrando todas.
 */
const CompletedGroupHeader = ({ count, expanded, onToggle }: { count: number; expanded: boolean; onToggle?: () => void }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={formatTasksCopy("completedGroup.label", { n: count })}
    accessibilityHint={TASKS_COPY["completedGroup.hint"]}
    accessibilityState={{ expanded }}
    onPress={onToggle}
    style={({ pressed }) => [styles.groupHeader, pressed && styles.pressed]}
  >
    <Text allowFontScaling style={styles.groupTitle}>
      {formatTasksCopy("completedGroup.title", { n: count })}
    </Text>
    <View style={expanded ? undefined : styles.chevronClosed}>
      <MaterialSymbol name="expand_less" color={theme.color["on-surface-variant"]} size={theme.navbar.iconSize} />
    </View>
  </Pressable>
);

type TaskRow = TasksScreenContentProps["visibleTasks"][number];

/** Linhas da lista virtualizada (#407): cards, o estado vazio e o cabeçalho do grupo de concluídas. */
type ListRow =
  | { kind: "task"; key: string; task: TaskRow }
  | { kind: "empty"; key: string }
  | { kind: "completedGroup"; key: string };

const ListSeparator = () => <View style={styles.separator} />;

/** Lista de Tarefas (protótipo 2 e 2.3), só de apresentação: estado e ações chegam por props. */
export const TasksScreenContent = ({
  visibleTasks,
  completedTasks = [],
  completedExpanded = false,
  toggleCompletedGroup,
  pendingCount,
  totalCount,
  filter,
  selectionMode,
  selectedIds,
  allSelectedPinned,
  allSelected,
  confirmDeleteVisible,
  deleteCount,
  deleteItems,
  deletedTasksNotice,
  categories,
  loading,
  errorKey,
  selectFilter,
  toggleCompleted,
  startSelection,
  toggleSelected,
  cancelSelection,
  toggleSelectAll,
  pinSelected,
  togglePinTask,
  requestDelete,
  requestDeleteTask,
  cancelDelete,
  confirmDelete,
  undoDelete,
  reload,
  onCreateTask,
  onEditTask,
  onOpenTask,
}: TasksScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const selectedCount = selectedIds.length;
  // Muda a cada mudança na seleção: o número e as marcas preenchidas pulam (motion.selection.pop).
  const selectionKey = selectedIds.join(",");
  // Menu do "•••" (menu-opcoes.md): uma tarefa por vez; a âncora é só posição na tela.
  const [menu, setMenu] = useState<{ id: string; anchor: OptionsMenuAnchor | null } | null>(null);
  const menuTask = menu ? [...visibleTasks, ...completedTasks].find((task) => task.id === menu.id) : undefined;
  const renderTask = (task: TaskRow) => (
    <TaskCard
      theme={theme}
      title={task.title}
      dueDate={task.dueLabel}
      category={task.category ? resolveCategoryDisplay(task.category, categories) : undefined}
      completed={task.completed}
      pinned={task.pinned}
      onToggleCompleted={() => toggleCompleted(task.id)}
      onPress={onOpenTask ? () => onOpenTask(task.id) : undefined}
      onLongPress={() => startSelection(task.id)}
      // ODS 1.3: uma tarefa, pelo "•••"; várias, pelo toque longo. O menu é também a alternativa acessível.
      onOptionsPress={(anchor) => setMenu({ id: task.id, anchor })}
      selectionMode={selectionMode}
      selected={selectedIds.includes(task.id)}
      selectionKey={selectionKey}
      onToggleSelected={() => toggleSelected(task.id)}
    />
  );
  const showEmpty = !loading && visibleTasks.length === 0 && !errorKey;
  const rows: ListRow[] = [
    ...visibleTasks.map((task): ListRow => ({ kind: "task", key: task.id, task })),
    ...(showEmpty ? [{ kind: "empty", key: "empty" } as const] : []),
    ...(completedTasks.length > 0 ? [{ kind: "completedGroup", key: "completed-group" } as const] : []),
    ...(completedExpanded ? completedTasks.map((task): ListRow => ({ kind: "task", key: task.id, task })) : []),
  ];
  const renderRow = ({ item }: { item: ListRow }) => {
    if (item.kind === "task") return renderTask(item.task);
    if (item.kind === "empty") return <EmptyOrbitState {...emptyCopyOf(filter, totalCount)} />;
    return <CompletedGroupHeader count={completedTasks.length} expanded={completedExpanded} onToggle={toggleCompletedGroup} />;
  };
  const showListTop = errorKey !== null || (loading && visibleTasks.length === 0);
  const closeMenu = () => setMenu(null);
  const [fabHeight, setFabHeight] = useState(0);

  return (
    <View style={styles.screen}>
      <CosmicSky />
      {selectionMode ? (
        <ContextualHeader
          count={selectedCount}
          countWord={selectedCount === 1 ? TASKS_COPY["selection.word.one"] : TASKS_COPY["selection.word.other"]}
          toggleAllLabel={allSelected ? TASKS_COPY["selection.clear"] : TASKS_COPY["selection.selectAll"]}
          onToggleAll={toggleSelectAll}
          onCancel={cancelSelection}
          popKey={selectionKey}
        />
      ) : null}

      <FlatList
        style={styles.scroll}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        ItemSeparatorComponent={ListSeparator}
        // Alternar o grupo ou a seleção redesenha as linhas já montadas.
        extraData={`${selectionKey}|${completedExpanded}|${filter}`}
        initialNumToRender={8}
        windowSize={7}
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: theme.space.md + insets.left,
            paddingRight: theme.space.md + insets.right,
          },
          selectionMode
            ? { paddingTop: theme.space.sm, paddingBottom: theme.size.dockClearance + insets.bottom }
            : // #408: espaço no fim para o último card não ficar atrás do botão flutuante.
              { paddingTop: insets.top + theme.primitive["space-32"], paddingBottom: theme.size.dockClearance },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            {selectionMode ? null : (
              <>
                <View style={styles.heading}>
                  <Text accessibilityRole="header" allowFontScaling style={styles.title}>
                    {TASKS_COPY.title}
                  </Text>
                  {/* ODS 1.3: com a lista vazia, o resumo some; a mensagem do planeta já diz o mesmo. */}
                  {totalCount > 0 ? (
                    <Text allowFontScaling style={styles.summary}>
                      {summaryOf(pendingCount, totalCount)}
                    </Text>
                  ) : null}
                </View>
                <FilterChips
                  theme={theme}
                  filters={FILTERS}
                  selectedFilter={filter}
                  onSelectFilter={selectFilter}
                  accessibilityLabel={TASKS_COPY.filters}
                />
              </>
            )}
            {showListTop ? (
              <View style={styles.listTop}>
                {errorKey ? (
                  <View style={styles.errorCard}>
                    <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorHeader}>
                      <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
                      <Text allowFontScaling style={styles.errorText}>
                        {TASKS_COPY[errorKey]}
                      </Text>
                    </View>
                    <PrimaryButton theme={theme} label={TASKS_COPY["error.retry"]} onPress={() => void reload()} />
                  </View>
                ) : null}
                {loading && visibleTasks.length === 0 ? <SkeletonCards accessibilityLabel={TASKS_COPY.loading} /> : null}
              </View>
            ) : null}
          </View>
        }
      />

      {selectionMode ? null : (
        <ExtendedFab
          theme={theme}
          testID="tasks-new-fab"
          label={TASKS_COPY.new}
          icon={<MaterialSymbol name="add" color={theme.button.label} size={theme.navbar.iconSize} />}
          onPress={onCreateTask}
          onLayout={(event) => setFabHeight(event.nativeEvent.layout.height)}
        />
      )}

      {selectionMode ? (
        <ContextualActionBar
          accessibilityLabel={TASKS_COPY["selection.actions"]}
          actions={[
            {
              id: "pin",
              label: allSelectedPinned ? TASKS_COPY["action.unpin"] : TASKS_COPY["action.pin"],
              accessibilityLabel: allSelectedPinned
                ? selectedCount === 1
                  ? TASKS_COPY["selection.unpin.one"]
                  : formatTasksCopy("selection.unpin.other", { n: selectedCount })
                : selectedCount === 1
                  ? TASKS_COPY["selection.pin.one"]
                  : formatTasksCopy("selection.pin.other", { n: selectedCount }),
              icon: "push_pin",
              variant: "tonal",
              onPress: pinSelected,
              disabled: selectedCount === 0,
            },
            {
              id: "delete",
              label: TASKS_COPY["menu.delete"],
              accessibilityLabel:
                selectedCount === 1 ? TASKS_COPY["selection.delete.one"] : formatTasksCopy("selection.delete.other", { n: selectedCount }),
              icon: "delete_outline",
              variant: "destructive",
              badge: selectedCount,
              onPress: requestDelete,
              disabled: selectedCount === 0,
            },
          ]}
        />
      ) : null}

      <OptionsMenu
        visible={menuTask !== undefined}
        anchor={menu?.anchor ?? null}
        accessibilityLabel={menuTask ? `Opções da tarefa: ${menuTask.title}` : ""}
        onClose={closeMenu}
        items={
          menuTask
            ? [
                { id: "edit", label: TASKS_COPY["action.edit"], icon: "edit", onPress: () => onEditTask?.(menuTask.id) },
                {
                  id: "pin",
                  label: menuTask.pinned ? TASKS_COPY["action.unpin"] : TASKS_COPY["action.pin"],
                  icon: "push_pin",
                  onPress: () => togglePinTask(menuTask.id),
                },
                {
                  id: "delete",
                  label: TASKS_COPY["menu.delete"],
                  icon: "delete_outline",
                  destructive: true,
                  onPress: () => requestDeleteTask(menuTask.id),
                },
              ]
            : []
        }
      />

      <DeleteConfirmSheet
        visible={confirmDeleteVisible}
        title={deleteCount === 1 ? TASKS_COPY["delete.title.one"] : formatTasksCopy("delete.title.other", { n: deleteCount })}
        message={TASKS_COPY["delete.message"]}
        items={deleteItems.map(({ id, title }) => ({ key: id, title }))}
        moreLabel={deleteItems.length - 3 === 1 ? TASKS_COPY["delete.more.one"] : formatTasksCopy("delete.more.other", { n: deleteItems.length - 3 })}
        itemsLabel={TASKS_COPY["delete.items"]}
        cancelLabel={TASKS_COPY["delete.cancel"]}
        confirmLabel={TASKS_COPY["delete.confirm"]}
        onCancel={cancelDelete}
        onConfirm={confirmDelete}
      />

      {deletedTasksNotice && undoDelete ? (
        <View
          style={[
            styles.snackbar,
            {
              // Com o botão flutuante à vista, o aviso fica acima dele.
              bottom: insets.bottom + theme.space.md + (selectionMode ? 0 : fabHeight + theme.space.sm),
              left: theme.space.md + insets.left,
              right: theme.space.md + insets.right,
            },
          ]}
        >
          <Snackbar
            message={
              deletedTasksNotice.count === 1 && deletedTasksNotice.title
                ? formatTasksCopy("deleted.one", { title: deletedTasksNotice.title })
                : formatTasksCopy("deleted.other", { n: deletedTasksNotice.count })
            }
            actionLabel={TASKS_COPY["deleted.undo"]}
            onAction={undoDelete}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: theme.space.md,
    paddingTop: theme.space.md,
    paddingBottom: theme.space.lg,
  },
  heading: { gap: theme.primitive["space-4"] },
  title: { ...theme.font.title, color: theme.color["on-surface"] },
  summary: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  // Mesmo ritmo de antes: md entre cabeçalho, filtros, botão e lista; sm entre os cards.
  header: { gap: theme.space.md, paddingBottom: theme.space.md },
  listTop: { gap: theme.space.sm },
  separator: { height: theme.space.sm },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: theme.target.minSize,
    marginTop: theme.space.sm,
    paddingHorizontal: theme.primitive["space-4"],
    borderRadius: theme.radius.md,
  },
  groupTitle: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  chevronClosed: { transform: [{ rotate: "180deg" }] },
  pressed: { opacity: theme.motion.opacityPressed },
  errorCard: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  errorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
  },
  errorText: { ...theme.font.body, color: theme.color["on-surface"], flex: 1 },
  snackbar: { position: "absolute", left: theme.space.md, right: theme.space.md },
});
