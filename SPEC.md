# Especificação de Aplicativo Mobile (PWA): Força Neural, Ballet & Bike

> **Instrução para o agente (Antigravity):** Utilize este documento como especificação completa (PRD + arquitetura + dados iniciais) para construir um aplicativo web **Mobile-First (PWA)** pronto para uso no celular, com suporte offline (`localStorage`) e estrutura modular baseada em JSON para facilitar futuras trocas de cronograma.

---

## 1. Visão Geral e Objetivo

Construir um aplicativo pessoal de acompanhamento de treino para uma rotina que combina:
- **Trabalho:** Segunda a sexta, das 07h00 às 16h00.
- **Bicicleta (transporte + velocidade):** 7,8 km ida + 7,8 km volta (15,6 km/dia) em dias sem chuva.
- **Ballet (iniciante):** 3x na semana à noite (em período letivo) ou pausa total (em período de férias).
- **Academia completa (50–60 min):** Foco em **força pura / força relativa** (adaptação neural com baixo ganho de volume muscular), geralmente às 16h30.

O aplicativo deve ser rápido de usar no celular entre as séries na academia, permitir alternar cenários do dia a dia (Aulas vs. Férias e Dia Seco vs. Dia de Chuva) e facilitar a substituição do cronograma quando houver uma nova periodização.

---

## 2. Stack Tecnológica Recomendada

- **Framework:** React + TypeScript + Vite
- **Estilização:** Tailwind CSS (design Mobile-First, suporte a Dark Mode padrão para uso na academia e à noite)
- **Ícones:** Lucide React
- **Persistência:** `localStorage` (para cargas, histórico de treinos, configurações e cronograma customizado)
- **Instalação no Celular:** Configuração de **PWA** (`manifest.json` + Service Worker simples) para permitir "Adicionar à tela inicial" no Android/iOS com aparência de app nativo e funcionamento offline.

---

## 3. Funcionalidades Principais

### 3.1. Seletores Rápidos no Topo (Contexto do Dia)
1. **Alternador de Período:** `Período de Aulas (Ballet 3x)` ↔ `Férias do Ballet`
   - Atualiza automaticamente o calendário semanal e os blocos recomendados.
2. **Alternador Climático (`Dia de Chuva`):**
   - Quando ativado no dia atual, oculta a meta de pedal (15,6 km) e substitui automaticamente por um card de **Rotina Alternativa de 15–20 min** (mobilidade de tornozelo, fortalecimento intrínseco dos pés e estabilização de quadril).

### 3.2. Tela Principal ("Hoje")
Exibe a linha do tempo do dia atual de forma limpa:
- **Manhã (pré-07h):** Instrução da ida de bike (ex.: Zona 2 leve) ou rotina de chuva.
- **Trabalho:** Bloco informativo discreto (07h00 – 16h00).
- **Tarde (16h30):** Card clicável do treino de Academia do dia (ou instrução de pedal forte/sprints na volta).
- **Noite:** Lembrete da aula de Ballet ou rotina leve em casa (nas férias).
- **Checklist rápido do dia:** Marcar Bike, Academia, Ballet e Alimentação (lembrete de lanche pré-treino 45–60 min antes).

### 3.3. Modo Treino Ativo (Academia & Bike)
Ao abrir um bloco de treino, o usuário vê cada exercício com:
- Nome, séries x repetições, intensidade (% 1RM ou RIR 1–2 na reserva) e notas técnicas.
- **Registro de Carga (kg):** Campo para anotar o peso usado em cada série, mostrando a **última carga registrada** como referência.
- **Indicador de Progressão:** Alerta visual discreto sugerindo testar **+2% a +5% de carga** quando o usuário completar 2 semanas seguidas no mesmo peso com boa velocidade.
- **Cronômetro de Descanso Neural Embutido:** Botão de 1 toque configurado automaticamente com o tempo exato do exercício (2 min, 2 min 30 s, 3 min ou 3 min 30 s), com alerta sonoro/vibração ao zerar.
- **Timer de Sprints (para o Bloco de Velocidade):** Cronômetro intervalado simples (6 ciclos de `15s esforço máximo` / `3 min giro leve`).

### 3.4. Visão Semanal ("Semana")
- Lista de Segunda a Domingo refletindo o período ativo (`Aulas` ou `Férias`).
- Permite clicar em qualquer dia para visualizar ou adiantar/trocar o treino daquele dia (caso a 3ª aula de ballet mude de dia na semana).

### 3.5. Tela de Reavaliação Semanal ("Reavaliação")
- Lembrete visual de check-in aos **domingos às 18h**.
- Formulário rápido com:
  - Percepção de fadiga nas pernas (1 a 5)
  - Evolução na velocidade da bike (nota + observação)
  - Estabilidade/salto no ballet (nota + observação)
  - Resumo automático dos treinos concluídos e cargas da semana
- **Botão "Copiar Resumo para Reavaliação":** Gera um texto formatado pronto para colar no chat de IA (Gemini) e solicitar ajustes de carga ou um novo cronograma.

### 3.6. Gerenciador de Cronograma (Adaptação Futura) — **OBRIGATÓRIO**
Para que o aplicativo seja facilmente adaptável sem precisar reprogramar o código:
- Todo o plano de treino deve ser lido a partir de um **único objeto JSON** salvo no estado/localStorage (tendo o JSON da Seção 4 como valor padrão).
- Criar uma tela **"Configurações / Cronograma"** com:
  1. **Exportar Cronograma Atual (JSON):** Botão para copiar ou baixar o arquivo `.json`.
  2. **Importar Novo Cronograma (JSON):** Caixa de texto + botão de upload de arquivo `.json` com validação de schema e botão "Aplicar novo cronograma".
  3. **Restaurar Padrão:** Botão de segurança para voltar ao cronograma original.
  4. **Editor Rápido de Exercícios:** Permitir editar nome, séries, reps e descanso de qualquer exercício diretamente na interface.

---

## 4. Dados Iniciais do Cronograma (`scheduleData.json`)

> **Nota para o Antigravity:** Utilize exatamente esta estrutura JSON como arquivo de dados padrão (`src/data/defaultSchedule.json`). Toda a UI deve ser renderizada dinamicamente a partir dela.

```json
{
  "version": "1.0",
  "cycleName": "Ciclo 1 - Força Neural, Ballet e Velocidade Bike",
  "workHours": {
    "start": "07:00",
    "end": "16:00"
  },
  "commute": {
    "distanceOneWayKm": 7.8,
    "distanceTotalKm": 15.6,
    "rainyDayRoutine": {
      "title": "Rotina Dia de Chuva (15–20 min)",
      "description": "Aproveite o tempo do deslocamento sem bike para proteger tornozelos e quadris.",
      "items": [
        "Mobilidade de tornozelo na parede (dorsiflexão) - 2x12 por lado",
        "Fortalecimento intrínseco dos pés (doming / puxar toalha) - 3x10 por pé",
        "Relevés lentos e controlados (subir 2s, descer 3s) - 3x8",
        "Estabilização de quadril (clamshell ou rotação externa com elástico) - 2x12 por lado"
      ]
    }
  },
  "workoutBlocks": {
    "forca_neural_base": {
      "id": "forca_neural_base",
      "name": "Bloco 1: Força Neural Base",
      "durationMin": 55,
      "focus": "Recrutamento neural, potência de arrancada e estabilidade de tornozelo",
      "warmup": "5 min bike leve ou mobilidade articular + 2 a 3 séries progressivas de aquecimento no primeiro exercício.",
      "exercises": [
        {
          "id": "agachamento_livre",
          "name": "Agachamento Livre (Back Squat)",
          "sets": 4,
          "reps": "4 reps",
          "intensity": "85% 1RM (1–2 reps na reserva)",
          "restSeconds": 180,
          "notes": "Desça com controle até a paralela e suba com máxima intenção de velocidade."
        },
        {
          "id": "rdl",
          "name": "Levantamento Terra Romeno (RDL)",
          "sets": 4,
          "reps": "5 reps",
          "intensity": "Carga alta controlada (1–2 RIR)",
          "restSeconds": 180,
          "notes": "Coluna neutra, projete o quadril para trás e estenda com vigor. Fortalece cadeia posterior para arabesques e pedal."
        },
        {
          "id": "panturrilha_smith",
          "name": "Panturrilha Unilateral no Smith",
          "sets": 4,
          "reps": "5 reps/perna",
          "intensity": "Pesado com controle",
          "restSeconds": 120,
          "notes": "Desça devagar em amplitude total e segure 2 segundos no relevé máximo."
        },
        {
          "id": "complemento_postura_1",
          "name": "Remada Curvada + Prancha Frontal (Complemento)",
          "sets": 3,
          "reps": "5 reps + 40s prancha",
          "intensity": "Moderada/Firme",
          "restSeconds": 90,
          "notes": "Finalização de 10 min para equilíbrio postural."
        }
      ]
    },
    "potencia_ballet": {
      "id": "potencia_ballet",
      "name": "Bloco 2: Potência e Ballet",
      "durationMin": 55,
      "focus": "Explosão nos saltos, força unilateral e controle de core/quadril",
      "warmup": "5 min mobilidade de quadril e tornozelos + saltitos leves preparatórios.",
      "exercises": [
        {
          "id": "box_jump",
          "name": "Salto na Caixa (Box Jump)",
          "sets": 4,
          "reps": "4 saltos",
          "intensity": "Potência máxima (início do treino)",
          "restSeconds": 150,
          "notes": "Fazer sempre com o sistema nervoso descansado. Aterrissagem macia e silenciosa; desça passo a passo."
        },
        {
          "id": "bulgaro",
          "name": "Agachamento Búlgaro com Halteres",
          "sets": 4,
          "reps": "4 reps/perna",
          "intensity": "Carga alta (1–2 RIR)",
          "restSeconds": 150,
          "notes": "Desça na vertical alinhando joelho e ponta do pé; suba de forma explosiva mantendo o quadril estável."
        },
        {
          "id": "elevacao_pernas",
          "name": "Elevação de Pernas na Barra Fixa",
          "sets": 4,
          "reps": "6 reps",
          "intensity": "Controle total",
          "restSeconds": 120,
          "notes": "Ombros ativos, sem balançar o tronco, descida controlada em 3 segundos."
        },
        {
          "id": "complemento_postura_2",
          "name": "Puxada Alta/Barra Fixa + Rotação Externa Quadril",
          "sets": 3,
          "reps": "5 reps + 12/lado elástico",
          "intensity": "Moderada/Firme",
          "restSeconds": 90,
          "notes": "Finalização de 10 min para postura e en dehors."
        }
      ]
    },
    "ferias_velocidade_academia": {
      "id": "ferias_velocidade_academia",
      "name": "Bloco 3: Férias e Força de Velocidade",
      "durationMin": 55,
      "focus": "Pico de potência na extensão de quadril para aceleração na bike",
      "warmup": "5 min mobilidade + 2 séries progressivas na Trap Bar.",
      "exercises": [
        {
          "id": "trap_bar",
          "name": "Terra na Barra Hexagonal (Trap Bar)",
          "sets": 5,
          "reps": "3 reps",
          "intensity": "85–90% 1RM",
          "restSeconds": 210,
          "notes": "Peito aberto, empurre o chão com força máxima para estender joelhos e quadris rapidamente."
        },
        {
          "id": "hip_thrust",
          "name": "Hip Thrust com Barra (Pausa no Topo)",
          "sets": 4,
          "reps": "5 reps",
          "intensity": "Carga alta + 2s pausa no topo",
          "restSeconds": 150,
          "notes": "Empurre com explosão e sustente 2 segundos de contração máxima no topo."
        },
        {
          "id": "remada_puxada_ferias",
          "name": "Remada ou Puxada + Panturrilha Isométrica",
          "sets": 3,
          "reps": "5 reps + 30s isometria",
          "intensity": "Firme",
          "restSeconds": 90,
          "notes": "Manutenção postural e rigidez tendínea."
        }
      ]
    },
    "sprints_bike": {
      "id": "sprints_bike",
      "name": "Treino de Sprints na Bike (Força-Velocidade)",
      "durationMin": 25,
      "focus": "Transferência direta de força neural para velocidade nos 7,8 km",
      "warmup": "10 min de giro leve antes do primeiro tiro.",
      "exercises": [
        {
          "id": "sprints_15s",
          "name": "Sprints Curtos de Força-Velocidade",
          "sets": 6,
          "reps": "15 seg esforço máximo",
          "intensity": "Máximo em marcha firme (trecho plano e seguro)",
          "restSeconds": 180,
          "notes": "Gire leve por 3 minutos entre cada sprint. Pode ser feito na volta para casa ou na ergométrica."
        }
      ]
    }
  },
  "schedules": {
    "aulas_ballet": {
      "label": "Período de Aulas (Ballet 3x/sem)",
      "days": {
        "segunda": {
          "bike": "Ida e volta em ritmo leve (Zona 2)",
          "gymBlockId": "forca_neural_base",
          "gymTime": "16:30",
          "ballet": null,
          "extra": "Lanche com carboidrato 45–60 min antes da academia."
        },
        "terca": {
          "bike": "Ida e volta em ritmo leve (Zona 2)",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": "Aula de Ballet à noite",
          "extra": "Foco em qualidade técnica sem fadiga de musculação."
        },
        "quarta": {
          "bike": "Ida leve + Volta em ritmo forte (cadência 90+ rpm ou 4x 2min forte / 2min leve)",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": null,
          "extra": "Dia sem academia para recuperação neural."
        },
        "quinta": {
          "bike": "Ida e volta em ritmo leve (Zona 2)",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": "Aula de Ballet à noite",
          "extra": "Hidratação e sono adequados."
        },
        "sexta": {
          "bike": "Ida e volta em ritmo leve (Zona 2)",
          "gymBlockId": "potencia_ballet",
          "gymTime": "16:30",
          "ballet": null,
          "extra": "Começar sempre pelo Box Jump com foco total."
        },
        "sabado": {
          "bike": "Livre / Descanso de deslocamento",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": "3ª Aula de Ballet",
          "extra": "Se a 3ª aula for em outro dia útil, ajuste na aba Semana para não juntar com academia pesada."
        },
        "domingo": {
          "bike": "Descanso total",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": null,
          "extra": "Mobilidade leve de quadril/tornozelo + Reavaliação Semanal às 18h."
        }
      }
    },
    "ferias_ballet": {
      "label": "Férias do Ballet",
      "days": {
        "segunda": {
          "bike": "Ida e volta em ritmo leve (Zona 2)",
          "gymBlockId": "forca_neural_base",
          "gymTime": "16:30",
          "ballet": null,
          "extra": "Foco em velocidade na fase concêntrica."
        },
        "terca": {
          "bike": "Ida leve + Volta com Sprints Curtos (6x15s)",
          "gymBlockId": "sprints_bike",
          "gymTime": "16:00",
          "ballet": "15 min em casa: relevés lentos, controle de tornozelo e alongamento",
          "extra": "Escolha um trecho plano e seguro para os tiros."
        },
        "quarta": {
          "bike": "Ida e volta em ritmo leve (Zona 2)",
          "gymBlockId": "potencia_ballet",
          "gymTime": "16:30",
          "ballet": null,
          "extra": "Respeitar os descansos de 2,5 min."
        },
        "quinta": {
          "bike": "Ida e volta em ritmo leve (recuperação ativa)",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": "15 min em casa: mobilidade de quadril e coluna",
          "extra": "Dia de recuperação do sistema nervoso."
        },
        "sexta": {
          "bike": "Ida e volta em ritmo leve (Zona 2)",
          "gymBlockId": "ferias_velocidade_academia",
          "gymTime": "16:30",
          "ballet": null,
          "extra": "Máximo foco em explosão na Trap Bar e Hip Thrust."
        },
        "sabado": {
          "bike": "Pedal de velocidade sustentada (30–45 min em ritmo forte contínuo)",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": "Manutenção leve de flexibilidade",
          "extra": "Manter cadência firme e postura estável."
        },
        "domingo": {
          "bike": "Descanso total",
          "gymBlockId": null,
          "gymTime": null,
          "ballet": null,
          "extra": "Reavaliação Semanal às 18h."
        }
      }
    }
  }
}
```

---

## 5. Diretrizes de UI/UX (Mobile-First)

- **Navegação Inferior (Bottom Navigation Bar):** 4 abas fixas para fácil alcance com o polegar:
  1. `Hoje`
  2. `Semana`
  3. `Reavaliação`
  4. `Cronograma` (Importar/Exportar/Editar JSON)
- **Paleta Visual:** Tema escuro moderno (ex.: fundo `slate-950`, cards `slate-900`, acento principal em `emerald` para concluído/bike e `violet` ou `amber` para força/ballet), garantindo alto contraste sob luz forte ou na academia.
- **Botões Grandes:** Alvos de toque com altura mínima de `48px` para iniciar timer de descanso ou marcar séries com as mãos suadas.
- **Feedback Claro:** Ao iniciar o descanso de 3 minutos, manter uma barra flutuante persistente no topo/rodapé caso o usuário role a tela.

---

## 6. Critérios de Aceite para Entrega no Antigravity

1. O aplicativo abre imediatamente na tela **"Hoje"** identificando automaticamente o dia da semana atual.
2. O usuário consegue alternar entre **Aulas** e **Férias**, e ativar o modo **Dia de Chuva**, vendo a tela atualizar em tempo real.
3. O **Timer de Descanso** funciona com contagem regressiva precisa, botão de pausar/resetar e som/vibração opcional ao finalizar.
4. O histórico de cargas e check-ins sobrevive ao recarregamento da página (`localStorage`).
5. A aba **Cronograma** permite colar um novo JSON válido e atualizar todo o aplicativo sem quebrar a interface.
6. O botão **Copiar Resumo para Reavaliação** copia um relatório limpo em texto para a área de transferência.