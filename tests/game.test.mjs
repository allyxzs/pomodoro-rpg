// Testes das regras puras do Pomodoro RPG (src/game.js).
// Runner nativo do Node, zero dependências: npm test
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN, modes, bosses, level, maxBoss, bossName,
  fresh, remaining, settle, move, valid,
} from '../src/game.js';

const NOW = 1_800_000_000_000; // instante fixo para os testes
const focus = (over = {}) => ({
  ...fresh(), phase: 'focus', minutes: 25, remaining: 25 * MIN,
  end: NOW + 25 * MIN, hp: 100, xp: 0, wins: 0, bossHp: 75, cycles: 0, ...over,
});

test('nível: 0–99 XP é 1, 100 XP é 2, 300 XP é 4 (Mestre do farol)', () => {
  assert.equal(level(0), 1);
  assert.equal(level(99), 1);
  assert.equal(level(100), 2);
  assert.equal(level(299), 3);
  assert.equal(level(300), 4);
});

test('chefe: vida máxima 75 + 25 por vitória, teto de 300 HP', () => {
  assert.equal(maxBoss(0), 75);
  assert.equal(maxBoss(1), 100);
  assert.equal(maxBoss(2), 125);
  assert.equal(maxBoss(8), 275);
  assert.equal(maxBoss(9), 300);
  assert.equal(maxBoss(10), 300);
  assert.equal(maxBoss(99), 300);
});

test('chefe: três criaturas se alternam e voltam à primeira', () => {
  assert.deepEqual(bosses, ['Mariposa da Distração', 'Arraia do Depois', 'Leviatã da Procrastinação']);
  assert.equal(bossName(0), 'Mariposa da Distração');
  assert.equal(bossName(1), 'Arraia do Depois');
  assert.equal(bossName(2), 'Leviatã da Procrastinação');
  assert.equal(bossName(3), 'Mariposa da Distração');
});

test('fresh(): guardião novo com 100 HP, 0 XP e chefe de 75 HP', () => {
  const s = fresh();
  assert.equal(s.phase, 'idle');
  assert.equal(s.minutes, 25);
  assert.equal(s.remaining, 25 * MIN);
  assert.equal(s.hp, 100);
  assert.equal(s.xp, 0);
  assert.equal(s.bossHp, 75);
  assert.equal(s.notes.length, 1);
  assert.equal(valid(s), true);
});

test('remaining(): usa o fim previsto durante o ciclo e o restante salvo fora dele', () => {
  const s = focus();
  assert.equal(remaining(s, NOW), 25 * MIN);
  assert.equal(remaining(s, NOW + 60_000), 24 * MIN);
  assert.equal(remaining(s, NOW + 25 * MIN + 1), 0);
  assert.equal(remaining(fresh(), NOW), 25 * MIN);
});

test('settle(): foco não termina antes do fim previsto', () => {
  const s = settle(focus(), NOW + 60_000);
  assert.equal(s.phase, 'focus');
  assert.equal(s.xp, 0);
});

test('settle(): foco de 25 min dá +25 XP e 25 de dano; descanso seguinte é de 5 min', () => {
  const s = settle(focus(), NOW + 25 * MIN);
  assert.equal(s.phase, 'restReady');
  assert.equal(s.xp, 25);
  assert.equal(s.bossHp, 50);
  assert.equal(s.cycles, 1);
  assert.equal(s.remaining, 5 * MIN);
  assert.match(s.notes[0], /\+25 XP/);
  assert.match(s.notes[0], /25 de dano/);
});

test('settle(): dano cresce +5 por nível acima do primeiro', () => {
  // Nível 2 (100 XP): foco de 25 min causa 30 de dano e dá 25 XP.
  const s = settle(focus({xp: 100}), NOW + 25 * MIN);
  assert.equal(s.bossHp, 45);
  assert.equal(s.xp, 125);
});

test('settle(): derrotar o chefe dá +40 XP, troca de criatura e renova a vida', () => {
  const s = settle(focus({bossHp: 20, xp: 95}), NOW + 25 * MIN);
  assert.equal(s.phase, 'restReady');
  assert.equal(s.xp, 95 + 25 + 40);
  assert.equal(s.wins, 1);
  assert.equal(s.bossHp, 100); // próximo chefe: maxBoss(1)
  assert.equal(level(s.xp), 2);
  assert.match(s.notes[0], /derrotado/);
});

test('settle(): após o quarto foco o descanso é de 15 min', () => {
  const s = settle(focus({cycles: 3}), NOW + 25 * MIN);
  assert.equal(s.cycles, 4);
  assert.equal(s.remaining, 15 * MIN);
  const s2 = settle(focus({cycles: 7}), NOW + 25 * MIN);
  assert.equal(s2.remaining, 15 * MIN);
});

test('settle(): descanso recupera 15 HP com teto de 100', () => {
  const brk = {...fresh(), phase: 'break', end: NOW + 5 * MIN, hp: 80, remaining: 5 * MIN};
  const s = settle(brk, NOW + 5 * MIN);
  assert.equal(s.phase, 'idle');
  assert.equal(s.hp, 95);
  const cheio = settle({...brk, hp: 95}, NOW + 5 * MIN);
  assert.equal(cheio.hp, 100);
});

test('settle(): descanso não termina antes da hora', () => {
  const brk = {...fresh(), phase: 'break', end: NOW + 5 * MIN, hp: 80};
  assert.equal(settle(brk, NOW + 60_000).phase, 'break');
});

test('move select: só em idle e só com duração válida (15, 25 ou 50)', () => {
  assert.equal(move(fresh(), 'select', NOW, 15).minutes, 15);
  assert.equal(move(fresh(), 'select', NOW, 50).remaining, 50 * MIN);
  assert.equal(move(fresh(), 'select', NOW, 30).minutes, 25);
  assert.equal(move(focus(), 'select', NOW, 15).minutes, 25);
  assert.deepEqual(modes, [15, 25, 50]);
});

test('move task: guarda a missão e corta em 100 caracteres', () => {
  const s = move(fresh(), 'task', NOW, 'x'.repeat(150));
  assert.equal(s.task.length, 100);
  assert.equal(move(fresh(), 'task', NOW, 'revisar o capítulo 3').task, 'revisar o capítulo 3');
});

test('move start: idle começa o foco, restReady começa o descanso, pausado retoma', () => {
  const f = move(fresh(), 'start', NOW);
  assert.equal(f.phase, 'focus');
  assert.equal(f.end, NOW + 25 * MIN);
  const r = move({...fresh(), phase: 'restReady', remaining: 5 * MIN}, 'start', NOW);
  assert.equal(r.phase, 'break');
  assert.equal(r.end, NOW + 5 * MIN);
  const p = move({...fresh(), phase: 'paused', remaining: 10 * MIN}, 'start', NOW);
  assert.equal(p.phase, 'focus');
  assert.equal(p.end, NOW + 10 * MIN);
  // Começar um foco já em foco não faz nada.
  assert.equal(move(focus(), 'start', NOW).end, NOW + 25 * MIN);
});

test('move pause/hide: −10 HP, pausa imediata e tempo preservado', () => {
  // Foco de 25 min, pausa 5 min depois: restam 20 min preservados.
  const s = move(focus(), 'pause', NOW + 5 * MIN);
  assert.equal(s.phase, 'paused');
  assert.equal(s.hp, 90);
  assert.equal(s.remaining, 20 * MIN);
  assert.equal(s.end, 0);
  assert.match(s.notes[0], /−10 HP/);
  const h = move(focus(), 'hide', NOW);
  assert.equal(h.phase, 'paused');
  assert.equal(h.hp, 90);
  assert.match(h.notes[0], /saiu da aba/);
});

test('move pause: com 10 HP o farol apaga e o ciclo recomeça do zero', () => {
  const s = move(focus({hp: 10}), 'pause', NOW);
  assert.equal(s.phase, 'down');
  assert.equal(s.hp, 0);
  assert.equal(s.remaining, 25 * MIN);
});

test('move pause: fora do foco não cobra HP (pausa já ativa não cobra de novo)', () => {
  assert.equal(move(fresh(), 'pause', NOW).hp, 100);
  assert.equal(move({...fresh(), phase: 'paused', hp: 90}, 'pause', NOW).hp, 90);
  assert.equal(move({...fresh(), phase: 'break', hp: 80}, 'pause', NOW).hp, 80);
});

test('move revive: farol apagado volta com 100 HP e conserva XP e batalha', () => {
  const down = {...fresh(), phase: 'down', hp: 0, xp: 55, wins: 1, bossHp: 40};
  const s = move(down, 'revive', NOW);
  assert.equal(s.phase, 'idle');
  assert.equal(s.hp, 100);
  assert.equal(s.xp, 55);
  assert.equal(s.wins, 1);
  assert.equal(s.bossHp, 40);
  assert.equal(move(fresh(), 'revive', NOW).phase, 'idle'); // sem efeito fora de down
});

test('move skip: pula o descanso sem curar e volta ao início do ciclo', () => {
  const s = move({...fresh(), phase: 'restReady', hp: 70}, 'skip', NOW);
  assert.equal(s.phase, 'idle');
  assert.equal(s.hp, 70);
  assert.equal(s.remaining, 25 * MIN);
  const b = move({...fresh(), phase: 'break', end: NOW + 5 * MIN}, 'skip', NOW);
  assert.equal(b.phase, 'idle');
  assert.equal(b.end, 0);
  assert.equal(move(focus(), 'skip', NOW).phase, 'focus'); // sem efeito no foco
});

test('move: ação desconhecida só reconcilia o prazo (não quebra o estado)', () => {
  const s = move(focus(), 'banana', NOW);
  assert.equal(s.phase, 'focus');
  const done = move(focus(), 'banana', NOW + 25 * MIN);
  assert.equal(done.phase, 'restReady');
});

test('diário: guarda no máximo os 6 registros mais recentes', () => {
  let s = fresh();
  for (let i = 0; i < 8; i++) {
    s = move({...s, phase: 'focus', end: NOW + 25 * MIN, hp: 100}, 'pause', NOW);
    s = move(s, 'start', NOW); // retoma para poder pausar de novo
    s = {...s, hp: 100}; // HP de teste: evita apagar o farol no meio do laço
  }
  assert.ok(s.notes.length <= 6);
  assert.equal(s.notes.length, 6);
});

test('valid(): aceita estados reais e rejeita saves adulterados', () => {
  assert.equal(valid(fresh()), true);
  assert.equal(valid(focus()), true);
  assert.equal(valid({...fresh(), phase: 'down', hp: 0}), true);
  const bad = (over) => valid({...fresh(), ...over});
  assert.equal(bad({minutes: 30}), false);
  assert.equal(bad({minutes: 99}), false);
  assert.equal(bad({hp: 101}), false);
  assert.equal(bad({hp: -1}), false);
  assert.equal(bad({bossHp: 0}), false);
  assert.equal(bad({bossHp: 76}), false); // acima de maxBoss(0) = 75
  assert.equal(bad({phase: 'banana'}), false);
  assert.equal(bad({phase: 'idle', end: 123}), false); // idle não tem fim
  assert.equal(bad({phase: 'focus', end: 0}), false); // foco precisa de fim
  assert.equal(bad({phase: 'idle', hp: 0}), false); // 0 HP só em down
  assert.equal(bad({phase: 'down', hp: 10}), false);
  assert.equal(bad({notes: ['ok', 42]}), false);
  assert.equal(bad({task: 42}), false);
  assert.equal(bad({remaining: 1.5}), false);
  assert.equal(valid(null), false);
  assert.equal(valid({}), false);
});
