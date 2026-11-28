# MeuAppTreino — Força Neural, Ballet & Bike (PWA)

Aplicativo Mobile-First (PWA) para acompanhamento de treino combinando:
- **Bicicleta (Transporte + Velocidade):** 7,8 km ida + 7,8 km volta (15,6 km/dia) ou **Rotina Dia de Chuva (15–20 min)**.
- **Academia (50–60 min):** Foco em força pura / força relativa (adaptação neural), registro de cargas (`kg`), indicador de progressão (`+2% a +5%` após 2 sessões seguidas no mesmo peso com boa velocidade) e **Cronômetro de Descanso Neural** persistente.
- **Ballet:** Alternador instantâneo entre **Período de Aulas (Ballet 3x/sem)** e **Férias do Ballet**, com possibilidade de ajustar/inverter dias na aba **Semana**.
- **Timer de Sprints na Bike:** Cronômetro intervalado dedicado (aquecimento + 6 ciclos de `15s esforço máximo` / `3 min giro leve`).
- **Reavaliação Semanal:** Check-in aos domingos às 18h com botão **Copiar Resumo para Reavaliação** pronto para colar no chat de IA.
- **Gerenciador de Cronograma (JSON):** Editor rápido de exercícios, exportação, importação com validação de schema e restauração do padrão (`src/data/defaultSchedule.json`).

## Comandos

```bash
npm install
npm run dev      # Servidor local
npm test         # Testes unitários (Vitest)
npm run build    # Build de produção + Service Worker (PWA)
```
