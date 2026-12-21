# Botão primário (PrimaryButton)

Origem no sistema base: Material 3, Filled button. Situação: Adaptado. Motivo da adaptação: aplicar as cores de ação, a forma e as regras oficiais de acessibilidade do Orbity à ação principal da tela.

Aplicação no Orbity: o componente corresponde à ação “+ Nova tarefa” do fluxo de criação descrito em [05-padroes.md](../05-padroes.md) e representa a ação principal da tela. A aparência e o comportamento seguem os [tokens do ODS](../02-tokens.md), os estados e os critérios de acessibilidade documentados abaixo.

## Quando usar

- Use para a ação principal da tela, como abrir o formulário de nova tarefa.
- Nas listas, “Nova tarefa” (#408) e “Nova rotina” (#460) são o [botão flutuante estendido](botao-flutuante.md), que usa este botão com a sombra `shadow.dock`.
- Execute a ação somente após a ativação pelo estudante.

## Quando não usar

- Não use para os filtros “Todos”, “Pendentes” e “Concluídas”: eles representam seleção.
- Não use para marcar uma tarefa como concluída, abrir o menu de opções ou compor a navegação inferior.
- Não use a mesma ênfase para várias ações concorrentes na mesma tela.
- Não use nos controles de tela que apenas abrem uma confirmação de exclusão. Dentro da folha de confirmação ([modal.md](modal.md)), a ação de excluir usa a variante [Destrutivo](#destrutivo-14), desde a 1.4.

## Anatomia

Os mesmos papéis desta anatomia se aplicam em qualquer tema, inclusive `themes.cosmic`.

1. Área interativa: fundo `button.bg`, cantos `button.radius`, altura mínima `button.min-height`, largura mínima `button.min-width`, `space.md` na horizontal e `space.sm` na vertical.
2. Rótulo: `button.label` e `font.label`, centralizado, escalável e sem truncamento.
3. Ícone opcional (prop `icon`): Material Symbols, como `add` em Nova tarefa e `play_arrow` em Iniciar foco, antes do rótulo, separado por `space.sm`, na mesma cor do texto. Enquanto falta o token de tamanho, a implementação usa `navbar.icon-size` (24 dp).
4. Foco externo: cor `button.focus-color`, espessura `button.focus-width` e afastamento `button.focus-offset`. O espaço é reservado sem foco para evitar deslocamento do conteúdo.
5. Alvo de toque: mínimo de 48 × 48 dp por meio de `button.min-height` e `button.min-width`. A altura cresce para acomodar texto ampliado.
6. Tamanho grande (prop `size="large"`): altura mínima `button.min-height` + `space.sm` (56 dp), cantos `radius.lg` e rótulo em `font.card-title`. Só no **Iniciar foco** do preparo do Modo Foco, que fica fixo no rodapé (#557).

No React Native, os números de dimensão representam unidades lógicas independentes de densidade. Não multiplique os tokens pela densidade física da tela.

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| Primário com texto | Ação principal cujo rótulo é suficiente | `button.bg`, `button.label`, `button.radius`, `button.min-height`, `button.min-width`, `font.label`, `space.sm`, `space.md` |
| Primário com ícone e texto | “Nova tarefa”; o ícone reforça a ação | Os mesmos tokens, com `space.sm` entre ícone e texto; token de tamanho do ícone pendente |
| Secundário tonal (1.4) | A ação do rodapé que desfaz a principal (ex.: "Desmarcar conclusão" no detalhe da tarefa) | Fundo `color.action-subtle`, contorno `color.border-control` de 1 dp, rótulo `color.on-surface` em `font.label`, ícone de 24 dp, `button.radius`, `button.min-height`; sem reflexo; ver [Secundário tonal](#secundário-tonal-14) |
| Texto (1.4) | Ações leves nos formulários e cabeçalhos ("Editar", "+ Adicionar descrição", "Sem horário", "Definir data") | Sem fundo, rótulo e ícone de 20 dp em `color.focus`, `font.label`, 48 dp de altura, `radius.md`; ver [Texto](#texto-14) |
| Destrutivo (1.4) | Só o "Excluir" da folha de confirmação | `button.bg-destructive`, `button.label-destructive`, `button.radius`, `button.min-height`, `font.label` em peso 700, ícone `delete_outline` de 20 dp; ver [Destrutivo](#destrutivo-14) |

### Tema cósmico global

Em qualquer tela, `PrimaryButton` usa `button.bg` sólido, `button.label` e `button.focus-color` resolvidos pelo tema. O gradiente `cosmicTokens.color.action` → `actionEnd` foi validado no protótipo 1.2 e está exportado em `cosmicGradients.action`; o componente passa a desenhá-lo quando o app tiver um componente de gradiente. No hover, use `actionHover`. Desde a 1.2, o pressionado usa escala e opacidade, e a sombra é `shadow.button` no lugar do halo roxo; a aparência desabilitada permanece pendente. Mantenha nome, papel, estado e alvo mínimo de 48 × 48 dp.

As tabelas base abaixo descrevem os temas legados. Consulte a matriz cósmica em [06-acessibilidade.md](../06-acessibilidade.md); paradas de gradiente não comprovam sua extensão completa.

A variante somente com ícone não faz parte deste componente. Os temas claro e escuro usam os mesmos nomes de tokens.

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Padrão | Fundo `button.bg`, texto `button.label`, tipografia `font.label` | Abre o formulário ao ativar “Nova tarefa” | Expõe nome e papel de botão |
| Hover | Fundo `button.bg-hover`; demais tokens mantidos | Realça ao passar o ponteiro; não se aplica em toque | Não revela informação exclusiva nem executa a ação |
| Pressionado | `button.bg` com `motion.scale-pressed` (0,96) e `motion.opacity-pressed` (0,8); rótulo mantido | Fornece feedback durante o toque; executa ao concluir a ativação | Mantém nome, papel e área interativa |
| Foco | Anel `button.focus-color`, `button.focus-width` e `button.focus-offset` | Identifica o controle na navegação por teclado | Contraste de 6,29:1 no claro e 6,50:1 no escuro, acima dos 3:1 exigidos para foco |
| Desabilitado | Cósmico: fundo `button.bg-disabled` (`#232052`) e texto `button.label-disabled` (`#BBB6E3`, 7,80:1). Legados: aparência pendente | Bloqueia a ativação | Expõe `{ disabled: true }` por `accessibilityState`; explique o motivo em texto próximo quando necessário |

Prioridade dos fundos: desabilitado, pressionado, hover, padrão. O foco é independente do fundo.

**Lacunas nos tokens:** a 1.2 resolveu `button.bg-pressed` por escala e opacidade, sem cor nova. `button.bg-hover` ainda não possui cor definida nos temas legados. O desabilitado foi definido na 1.2 só para o tema cósmico, com cores sólidas já existentes; nos legados, a mesma combinação ficaria abaixo de 4,5:1 (4,24:1 no claro e 4,35:1 no escuro) e continua pendente. Também falta o token de tamanho do ícone. Não substitua essas lacunas por valores arbitrários. Nos temas legados, a implementação entrega o comportamento e a semântica do estado desabilitado, mantendo o visual padrão até a definição dos tokens.

## Acessibilidade

- Em uma ação que abre um endereço externo, como a política de privacidade (#176), use `accessibilityRole="link"` e uma dica que informe a saída para o navegador. O componente mantém os mesmos tokens, foco e estados; o papel padrão das demais ações continua `button`.

- Alvo de toque mínimo: 48 × 48 dp, formalizado por `target.min-size`, `button.min-height` e `button.min-width`.
- Contraste padrão: `button.label` sobre `button.bg` resulta em **6,29:1 no modo claro** e **6,50:1 no escuro**, acima do mínimo de 4,5:1 para `font.label`.
- Foco: use anel sólido de 2 dp, afastamento de 2 dp e `button.focus-color`. Não remova o indicador sem alternativa equivalente.
- Leitor de tela: anuncie o rótulo, o papel de botão e o estado desabilitado. Use `accessibilityHint` somente quando a consequência não estiver clara no rótulo.
- Ícone acompanhado pelo mesmo texto é decorativo e deve ser ocultado do leitor de tela para evitar anúncio duplicado.
- Texto ampliado: preserve `allowFontScaling`, permita quebra de linha e crescimento vertical; não use `height`, `numberOfLines` ou truncamento no rótulo.
- Ordem de foco: filtros, “Nova tarefa” e controles das tarefas. Ao abrir o formulário, transfira o foco para o primeiro controle e restaure-o ao botão quando o formulário for fechado.
- Movimento: o componente não depende de animação. A escala do pressionado é desligada quando o sistema pede movimento reduzido; a opacidade continua como feedback.

Os cálculos e as regras completas estão em [06-acessibilidade.md](../06-acessibilidade.md).

## Faça e evite

- **Faça:** use um rótulo que explique a ação e mantenha a criação sob controle do estudante.
- **Faça:** use os tokens do tema ativo, mantenha o alvo de 48 × 48 dp e preserve o foco visível.
- **Evite:** usar apenas “+” como rótulo ou anunciar o ícone e o texto separadamente.
- **Evite:** fixar a altura do botão ou truncar seu rótulo.
- **Evite:** reutilizar este botão como filtro selecionável ou checkbox.
- **Evite:** inferir cores, bordas ou medidas a partir de referências visuais; siga os tokens documentados.

## Destrutivo (1.4)

- Fundo `button.bg-destructive` (`color.error`) e rótulo e ícone em `button.label-destructive` (cósmico `color.surface`, `#030417`): **5,40:1**. O limite do botão fica em 4,77:1 sobre `#141332` e 5,04:1 sobre `#0D0E26`, acima dos 3:1 de controle (WCAG 1.4.11).
- Só na ação de confirmar a exclusão, dentro da folha de confirmação ([modal.md](modal.md)), sempre ao lado de "Cancelar". Nunca como botão principal da tela, nos controles que só abrem a confirmação (o "Excluir" da barra de seleção e do menu continua com ícone em `color.error` e rótulo em `color.on-surface`) nem com o reflexo laminado.
- O vermelho não é o único sinal: o rótulo diz "Excluir" e o ícone de lixeira acompanha.
- Pressionado e foco iguais aos do primário. Nos temas legados, a combinação fica pendente (lacuna, como o desabilitado).
- Desfaz a decisão da 1.3 (issue #151), que mantinha a confirmação no `PrimaryButton` sem variante destrutiva.

## Secundário tonal (1.4)

- Para a ação que desfaz a principal no mesmo lugar dela, sem competir com o botão primário de outras telas. `#FAF9FF` sobre `#232052` = 15,18:1; o contorno `color.border-control` passa de 3:1 contra o rodapé.
- Componente `SecondaryButton.tsx`.

## Texto (1.4)

- Rótulo em `color.focus` (`#D4A3FF` sobre o fundo e os cards cósmicos fica acima de 4,5:1), ícone opcional de 20 dp antes do rótulo e área de 48 dp.
- Componente `TextButton.tsx`.

## Reflexo laminado (1.4)

- Prop `shine` do `PrimaryButton`: uma faixa clara inclinada (`effect.shine.*`: `color.on-surface` a 12% no pico, 45% da largura, 20°) atravessa o botão a cada 3,6 s, atrás do rótulo. `shineDelay` desencontra botões vizinhos. Nos botões de criar e salvar dos formulários (Nova tarefa, Nova rotina), a passagem é mais espaçada: a cada 6 s (`effect.shine.period-form`), começando 0,4 s depois de abrir.
- Só no botão principal da tela (Iniciar foco na Tela Inicial e na configuração do Modo Foco, Criar tarefa, Criar rotina, Salvar, Marcar como concluída no detalhe da tarefa e Concluir rotina no detalhe da rotina, estes no ritmo de formulário; Concluir rotina passa ao ritmo normal quando todas as tarefas estão marcadas) e nos botões de coletar poeira estelar ([moeda.md](moeda.md)). Não use em botões secundários nem em vários botões da mesma tela.
- No pior instante, o rótulo `#FAF9FF` sobre `color.action` fica em 4,61:1 (AA). Desabilitado ou com movimento reduzido, o reflexo não aparece.

## Código

A implementação está em [PrimaryButton.tsx](../../src/view/components/PrimaryButton.tsx) e pode ser visualizada pelas [histórias do Storybook](../../src/view/components/PrimaryButton.stories.tsx). Execute `npm run storybook:dev`, abra `http://localhost:6006` e use Tab para inspecionar o foco.

Trecho real da variante com texto:

```tsx
<View style={styles.focusContainer}>
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityHint={accessibilityHint}
    accessibilityState={{ disabled }}
    disabled={disabled}
    onPress={onPress}
    onFocus={() => setIsFocused(true)}
    onBlur={() => setIsFocused(false)}
    style={styles.button}
  >
    <Text allowFontScaling style={styles.label}>
      {label}
    </Text>
  </Pressable>
</View>
```

O tema resolve `button.min-height`, `button.min-width`, `button.focus-color`, `button.focus-width` e `button.focus-offset` a partir de `02-tokens.md`. O pressionado e a sombra seguem a 1.2; a aparência de hover e desabilitado permanece pendente das lacunas registradas acima.

Validação necessária em integração: interação por toque e teclado, anúncio em TalkBack e VoiceOver, texto ampliado até 200%, restauração de foco após fechar o formulário e aparência em ambos os temas.

## Mudanças da 1.2

- Sombra escura `shadow.button` no lugar do halo roxo: o destaque vem do fundo sólido.
- Pressionado com `motion.scale-pressed` e `motion.opacity-pressed` em `motion.duration.short`, implementado em `PrimaryButton.tsx`.
- Gradiente `action` → `action-end` validado e exportado em `cosmicGradients.action`; desenho pendente de componente de gradiente.
