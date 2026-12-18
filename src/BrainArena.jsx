import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Brain, Trophy, Target, Zap, Timer, Play, RotateCcw, Pause, ArrowLeft,
  Grid3X3, Flame, Medal, TrendingUp, ChevronRight, Gamepad2, Crosshair
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');

function arenaFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem('career-academy-token');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(`${API_BASE}${path}`, { ...options, headers });
}

async function arenaJson(path, options = {}) {
  const response = await arenaFetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Brain Arena request failed');
  return data;
}

const fallbackGames = [
  ['memory-master', 'Memory Master', 'Memory', 'Memory'], ['number-recall', 'Number Recall', 'Memory', 'Memory'],
  ['card-match', 'Card Match', 'Memory', 'Memory'], ['sequence-memory', 'Sequence Memory', 'Memory', 'Pattern recognition'],
  ['pattern-hunter', 'Pattern Hunter', 'Logic', 'Logical reasoning'], ['logic-detective', 'Logic Detective', 'Logic', 'Logical reasoning'],
  ['sudoku-challenge', 'Sudoku Challenge', 'Logic', 'Logical reasoning'], ['chess-puzzle', 'Chess Puzzle', 'Logic', 'Decision-making'],
  ['focus-finder', 'Focus Finder', 'Attention', 'Concentration'], ['spot-the-difference', 'Spot the Difference', 'Attention', 'Attention'],
  ['color-challenge', 'Color Challenge', 'Attention', 'Attention'], ['object-hunt', 'Object Hunt', 'Attention', 'Attention'],
  ['number-ninja', 'Number Ninja', 'Numerical', 'Numerical ability'], ['2048-challenge', '2048 Challenge', 'Numerical', 'Numerical ability'],
  ['math-sprint', 'Math Sprint', 'Numerical', 'Numerical ability'], ['number-sequence', 'Number Sequence', 'Numerical', 'Pattern recognition'],
  ['maze-runner', 'Maze Runner', 'Problem solving', 'Spatial reasoning'], ['tower-challenge', 'Tower Challenge', 'Problem solving', 'Problem-solving'],
  ['block-puzzle', 'Block Puzzle', 'Problem solving', 'Spatial reasoning'], ['strategy-quest', 'Strategy Quest', 'Problem solving', 'Decision-making'],
  ['reaction-rush', 'Reaction Rush', 'Reaction', 'Reaction speed'], ['quick-tap', 'Quick Tap', 'Reaction', 'Reaction speed'],
  ['speed-sort', 'Speed Sort', 'Reaction', 'Decision-making'], ['quick-decision', 'Quick Decision', 'Reaction', 'Decision-making'],
].map(([id, name, category, skill]) => ({ id, name, category, skill, difficulty: 'medium', duration: 4 }));

function levelName(xp) {
  if (xp >= 2500) return 'Master Thinker';
  if (xp >= 1600) return 'Strategic Thinker';
  if (xp >= 900) return 'Brain Challenger';
  if (xp >= 400) return 'Logic Explorer';
  if (xp >= 150) return 'Curious Mind';
  return 'Beginner Thinker';
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const patternPalette = ['#8067ef', '#22b8ae', '#e99343', '#dc5d8a'];
const patternShapes = ['●', '▲', '◆', '■', '★'];

function patternToken(item) {
  return `${item.shape}|${item.color}|${item.size}`;
}

function makePatternRound(difficulty, roundNumber) {
  const [purple, teal, orange, rose] = patternPalette;
  const templates = [
    {
      title: 'Alternating shapes',
      hint: 'Follow the repeating two-shape cycle.',
      cycle: [
        { shape: '●', color: purple, size: 34 },
        { shape: '▲', color: purple, size: 34 },
      ],
      choices: patternShapes.map((shape) => ({ shape, color: purple, size: 34 })),
    },
    {
      title: 'Alternating colors',
      hint: 'The shape stays the same while its color alternates.',
      cycle: [
        { shape: '◆', color: teal, size: 34 },
        { shape: '◆', color: orange, size: 34 },
      ],
      choices: patternPalette.map((color) => ({ shape: '◆', color, size: 34 })),
    },
    {
      title: 'Three-shape cycle',
      hint: 'Watch the order of the three different shapes.',
      cycle: [
        { shape: '◆', color: purple, size: 34 },
        { shape: '●', color: purple, size: 34 },
        { shape: '▲', color: purple, size: 34 },
      ],
      choices: patternShapes.map((shape) => ({ shape, color: purple, size: 34 })),
    },
    {
      title: 'Growing shapes',
      hint: 'Notice how each shape grows by the same amount.',
      sequence: [22, 30, 38, 46].map((size) => ({ shape: '●', color: teal, size })),
      answer: { shape: '●', color: teal, size: 54 },
      choices: [30, 42, 54, 62].map((size) => ({ shape: '●', color: teal, size })),
    },
    {
      title: 'Shape and color cycle',
      hint: 'Track both the shape and color as the pattern repeats.',
      cycle: [
        { shape: '●', color: purple, size: 34 },
        { shape: '▲', color: teal, size: 34 },
        { shape: '◆', color: orange, size: 34 },
        { shape: '■', color: rose, size: 34 },
      ],
      choices: [
        { shape: '●', color: purple, size: 34 },
        { shape: '▲', color: teal, size: 34 },
        { shape: '◆', color: orange, size: 34 },
        { shape: '■', color: rose, size: 34 },
      ],
    },
  ];
  const availableTemplates = difficulty === 'easy'
    ? templates.slice(0, 2)
    : difficulty === 'medium'
      ? templates.slice(0, 4)
      : templates;
  const template = availableTemplates[(roundNumber - 1) % availableTemplates.length];
  let patternItems;
  let answerItem;

  if (template.sequence) {
    patternItems = template.sequence;
    answerItem = template.answer;
  } else {
    const length = difficulty === 'hard' ? 7 : difficulty === 'medium' ? 6 : 5;
    patternItems = Array.from({ length }, (_, index) => template.cycle[index % template.cycle.length]);
    answerItem = template.cycle[length % template.cycle.length];
  }

  const patternOptions = [...template.choices]
    .filter((item, index, list) => list.findIndex((choice) => patternToken(choice) === patternToken(item)) === index)
    .sort(() => Math.random() - 0.5);
  return {
    prompt: 'Which visual tile completes the pattern?',
    patternTitle: template.title,
    patternHint: template.hint,
    patternItems,
    patternOptions,
    answer: patternToken(answerItem),
    options: patternOptions.map(patternToken),
  };
}

function BrainArenaHome({ navigateToGame }) {
  const navigate = useNavigate();
  const [games, setGames] = useState(fallbackGames);
  const [overview, setOverview] = useState({ xp: 0, level: 1, level_name: 'Beginner Thinker', games_played: 0, average_accuracy: 0 });
  const [missions, setMissions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    Promise.all([
      arenaJson('/api/brain-arena/games').catch(() => fallbackGames),
      arenaJson('/api/brain-arena/analytics/overview').catch(() => null),
      arenaJson('/api/brain-arena/missions').catch(() => []),
      arenaJson('/api/brain-arena/leaderboard?limit=5').catch(() => []),
      arenaJson('/api/brain-arena/recommendations').catch(() => []),
    ]).then(([gameData, overviewData, missionData, boardData, recommendationData]) => {
      setGames(gameData);
      if (overviewData) setOverview(overviewData);
      setMissions(missionData);
      setLeaderboard(boardData);
      setRecommendations(recommendationData.length ? recommendationData : gameData.slice(0, 3));
    });
  }, []);

  return (
    <div className="arena-page">
      <section className="arena-hero">
        <div>
          <p className="arena-kicker"><Zap size={15} /> COGNITIVE TRAINING</p>
          <h1>Brain Arena</h1>
          <p>Build sharper skills with focused games, missions and measurable progress.</p>
          <button className="arena-primary" onClick={() => navigate('/brain-arena/explore')}><Gamepad2 size={18} /> Explore games</button>
        </div>
        <div className="arena-level-card">
          <div className="arena-avatar"><Brain size={38} /></div>
          <div><span>Level {overview.level}</span><strong>{overview.level_name || levelName(overview.xp)}</strong></div>
          <div className="arena-xp"><Zap size={16} /> {overview.xp} XP</div>
        </div>
      </section>

      <section className="arena-stat-grid">
        <div><span><Flame size={18} /></span><strong>{overview.streak || 0}</strong><small>Day streak</small></div>
        <div><span><Gamepad2 size={18} /></span><strong>{overview.games_played}</strong><small>Games played</small></div>
        <div><span><Target size={18} /></span><strong>{overview.average_accuracy}%</strong><small>Avg accuracy</small></div>
        <div><span><Trophy size={18} /></span><strong>{missions.filter((item) => item.status === 'completed').length}</strong><small>Missions done</small></div>
      </section>

      <div className="arena-section-heading">
        <div><p>Featured</p><h2>Recommended for you</h2></div>
        <button onClick={() => navigate('/brain-arena/explore')}>View all <ChevronRight size={16} /></button>
      </div>
      <div className="arena-game-grid">
        {recommendations.slice(0, 4).map((game, index) => (
          <button className={`arena-game-card tone-${index % 4}`} key={game.id} onClick={() => navigateToGame(game.id)}>
            <div className="arena-game-icon">{game.category === 'Memory' ? <Brain /> : game.category === 'Reaction' ? <Zap /> : <Crosshair />}</div>
            <span>{game.category}</span><h3>{game.name}</h3><small>{game.duration || 4} min · {game.skill}</small>
            <div className="arena-play"><Play size={15} fill="currentColor" /> Play</div>
          </button>
        ))}
      </div>

      <div className="arena-two-col">
        <section className="arena-panel">
          <div className="arena-section-heading compact"><div><p>Today</p><h2>Mission progress</h2></div></div>
          {missions.slice(0, 3).map((mission) => (
            <button className="arena-mission-row" key={mission.id} onClick={() => navigate('/brain-arena/missions')}>
              <div className="mission-icon"><Medal size={18} /></div>
              <div className="mission-copy"><strong>{mission.name}</strong><span>{mission.completed_games?.length || 0}/{mission.games.length} games</span></div>
              <div className="arena-progress"><i style={{ width: `${mission.completion_percent || 0}%` }} /></div>
              <b>{mission.completion_percent || 0}%</b>
            </button>
          ))}
          {!missions.length && <p className="arena-empty">Complete games to begin missions.</p>}
        </section>
        <section className="arena-panel leaderboard-panel">
          <div className="arena-section-heading compact"><div><p>Community</p><h2>Leaderboard</h2></div></div>
          {leaderboard.slice(0, 5).map((player) => (
            <div className="leader-row" key={`${player.rank}-${player.name}`}>
              <b>{player.rank}</b><div className="leader-avatar">{player.name?.[0] || 'S'}</div>
              <strong>{player.name}</strong><span>{player.xp} XP</span>
            </div>
          ))}
          {!leaderboard.length && <p className="arena-empty">Be the first on the leaderboard.</p>}
        </section>
      </div>
    </div>
  );
}

function ExploreGames() {
  const navigate = useNavigate();
  const [games, setGames] = useState(fallbackGames);
  const [category, setCategory] = useState('All');
  useEffect(() => { arenaJson('/api/brain-arena/games').then(setGames).catch(() => setGames(fallbackGames)); }, []);
  const categories = ['All', ...new Set(games.map((game) => game.category))];
  const visible = category === 'All' ? games : games.filter((game) => game.category === category);
  return (
    <div className="arena-page">
      <div className="arena-page-title"><button className="arena-icon-btn" onClick={() => navigate('/brain-arena')}><ArrowLeft size={19} /></button><div><p>Game library</p><h1>Explore games</h1></div></div>
      <div className="arena-filter-row">{categories.map((item) => <button className={category === item ? 'active' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>
      <div className="arena-game-grid explore-grid">
        {visible.map((game, index) => (
          <button className={`arena-game-card tone-${index % 4}`} key={game.id} onClick={() => navigate(`/brain-arena/play/${game.id}`)}>
            <div className="arena-game-icon"><Grid3X3 /></div><span>{game.category}</span><h3>{game.name}</h3>
            <small>{game.duration || 4} min · {game.skill}</small><div className="arena-play"><Play size={15} fill="currentColor" /> Play</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function MissionsPage() {
  const navigate = useNavigate();
  const [missions, setMissions] = useState([]);
  useEffect(() => { arenaJson('/api/brain-arena/missions').then(setMissions).catch(() => setMissions([])); }, []);
  return (
    <div className="arena-page">
      <div className="arena-page-title"><button className="arena-icon-btn" onClick={() => navigate('/brain-arena')}><ArrowLeft size={19} /></button><div><p>Challenges</p><h1>Missions</h1></div></div>
      <div className="arena-mission-grid">
        {missions.map((mission) => (
          <section className="arena-panel arena-mission-card" key={mission.id}>
            <div className="mission-card-top"><div className="mission-icon"><Medal /></div><span>{mission.status}</span></div>
            <h2>{mission.name}</h2><p>Complete all required games in this mission.</p>
            <div className="arena-progress large"><i style={{ width: `${mission.completion_percent}%` }} /></div>
            <div className="mission-card-meta"><strong>{mission.completion_percent}% complete</strong><span>{mission.xp} XP reward</span></div>
            <div className="mission-games">{mission.games.map((gameId) => <button key={gameId} onClick={() => navigate(`/brain-arena/play/${gameId}`)}>{fallbackGames.find((g) => g.id === gameId)?.name || gameId}</button>)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

function PerformancePage() {
  const [skills, setSkills] = useState([]);
  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState([]);
  const navigate = useNavigate();
  useEffect(() => {
    Promise.all([
      arenaJson('/api/brain-arena/analytics/skills').catch(() => []),
      arenaJson('/api/brain-arena/analytics/overview').catch(() => null),
      arenaJson('/api/brain-arena/analytics/trends').catch(() => ({ weekly: [] })),
    ]).then(([skillData, overviewData, trendData]) => {
      setSkills(skillData);
      setOverview(overviewData);
      setTrends(trendData.weekly || []);
    });
  }, []);
  return (
    <div className="arena-page">
      <div className="arena-page-title"><button className="arena-icon-btn" onClick={() => navigate('/brain-arena')}><ArrowLeft size={19} /></button><div><p>Insights</p><h1>My performance</h1></div></div>
      <div className="arena-stat-grid">
        <div><span><Target /></span><strong>{overview?.average_accuracy || 0}%</strong><small>Accuracy</small></div>
        <div><span><Zap /></span><strong>{overview?.xp || 0}</strong><small>Total XP</small></div>
        <div><span><Gamepad2 /></span><strong>{overview?.games_played || 0}</strong><small>Games</small></div>
        <div><span><TrendingUp /></span><strong>{overview?.level_name || 'Beginner'}</strong><small>Level</small></div>
      </div>
      <section className="arena-panel skills-panel">
        <h2>Skill profile</h2>
        {!skills.length && <p className="arena-empty">Play at least 2–3 games to build a transparent skill report.</p>}
        {skills.map((skill) => (
          <div className="skill-row" key={skill.skill}>
            <div><strong>{skill.skill}</strong><span>{skill.label} · {skill.samples} samples</span></div>
            <div className="arena-progress"><i style={{ width: `${skill.average_accuracy}%` }} /></div><b>{skill.average_accuracy}%</b>
          </div>
        ))}
      </section>
      {trends.length > 0 && <section className="arena-panel"><h2>Recent accuracy trend</h2><div className="arena-bars">{trends.slice(-12).map((item, index) => <div key={index}><i style={{ height: `${Math.max(8, item.accuracy)}%` }} /><small>{item.date?.slice(5)}</small></div>)}</div></section>}
    </div>
  );
}

function makeRound(gameId, difficulty, roundNumber) {
  const difficultyScale = difficulty === 'hard' ? 18 : difficulty === 'medium' ? 10 : 5;
  const scale = difficultyScale + Math.min(roundNumber - 1, 5) * 2;
  const numericOptions = (value) => {
    const values = new Set([value]);
    while (values.size < 4) {
      const offset = randomInt(1, 12) * (Math.random() < 0.5 ? -1 : 1);
      values.add(value + offset);
    }
    return [...values].map(String).sort(() => Math.random() - 0.5);
  };
  let a = randomInt(scale, scale * 4);
  const b = randomInt(2, scale);
  const operation = gameId === 'math-sprint'
    ? ['+', '-', '×', '÷'][randomInt(0, 3)]
    : ['+', '-', '×'][randomInt(0, 2)];
  if (operation === '÷') a = b * randomInt(2, scale);
  const answer = operation === '+'
    ? a + b
    : operation === '-'
      ? a - b
      : operation === '÷'
        ? a / b
        : a * b;

  if (gameId === 'memory-master') {
    const palette = ['coral', 'violet', 'cyan', 'amber'];
    const sequence = Array.from({ length: Math.min(3 + roundNumber, difficulty === 'hard' ? 9 : 7) }, () => palette[randomInt(0, palette.length - 1)]);
    return { type: 'simon', prompt: 'Watch the flashes, then repeat the color sequence.', sequence, answer: sequence.join(','), options: [] };
  }
  if (gameId === 'number-recall') {
    const sequence = Array.from({ length: Math.min(3 + roundNumber, difficulty === 'hard' ? 9 : 7) }, () => String(randomInt(0, 9)));
    return { type: 'number-recall', prompt: 'Memorize the digits, then enter them in order.', sequence, answer: sequence.join(''), options: [] };
  }
  if (gameId === 'sequence-memory') {
    const sequence = Array.from({ length: Math.min(3 + roundNumber, difficulty === 'hard' ? 9 : 6) }, () => randomInt(0, 15));
    return { type: 'sequence-grid', prompt: 'Watch the tiles light up, then repeat their order.', sequence, answer: sequence.join(','), options: [] };
  }
  if (gameId === 'card-match') {
    const pairCount = difficulty === 'hard' ? 12 : difficulty === 'medium' ? 8 : 4;
    return { type: 'card-match', pairCount, prompt: 'Turn over two cards at a time and find every matching pair.', answer: 'matched', options: [] };
  }
  if (gameId === 'pattern-hunter') {
    return makePatternRound(difficulty, roundNumber);
  }
  if (gameId === 'logic-detective') {
    const puzzles = [
      {
        prompt: 'Three friends each have a different pet: a cat, a dog, or a fish.',
        clue: 'Noah has the fish. Mira does not have the dog. Omar does not have the cat.',
        question: 'Who has the dog?',
        answer: 'Omar',
        options: ['Mira', 'Noah', 'Omar'],
        explanation: 'Noah already has the fish. Mira cannot have the dog, so Omar has the dog.',
      },
      {
        prompt: 'Tia, Uma, and Vic each chose a different drink: tea, coffee, or juice.',
        clue: 'Uma chose tea. Tia did not choose coffee. Vic did not choose juice.',
        question: 'Who chose coffee?',
        answer: 'Vic',
        options: ['Tia', 'Uma', 'Vic'],
        explanation: 'Uma has tea, and Tia cannot have coffee. Therefore Vic chose coffee.',
      },
      {
        prompt: 'Raj, Sana, and Teo each chose a different book: red, blue, or green.',
        clue: 'Sana chose blue. Raj did not choose red. Teo did not choose green.',
        question: 'Who chose the red book?',
        answer: 'Teo',
        options: ['Raj', 'Sana', 'Teo'],
        explanation: 'Sana has blue. Raj cannot have red, so Teo has red.',
      },
    ];
    return { type: 'logic', ...puzzles[(roundNumber - 1) % puzzles.length] };
  }
  if (gameId === 'sudoku-challenge') {
    return {
      type: 'sudoku',
      prompt: 'Fill the empty cells. Each row, column, and 2×2 box must contain 1–4 once.',
      solution: [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]],
      givens: [[1, 0, 3, 4], [3, 4, 0, 2], [0, 1, 4, 3], [4, 3, 2, 0]],
      answer: 'solved',
      options: [],
    };
  }
  if (gameId === 'chess-puzzle') {
    const puzzles = [
      { knight: [5, 2], queen: [3, 3] },
      { knight: [5, 5], queen: [3, 4] },
      { knight: [2, 1], queen: [4, 2] },
      { knight: [2, 6], queen: [4, 5] },
      { knight: [4, 1], queen: [2, 2] },
    ];
    const puzzle = puzzles[(roundNumber - 1) % puzzles.length];
    return {
      type: 'chess',
      prompt: 'White to move: capture the exposed black queen with your knight.',
      pieces: [
        { row: 7, col: 4, symbol: '♔', color: 'white' },
        { row: puzzle.knight[0], col: puzzle.knight[1], symbol: '♘', color: 'white' },
        { row: 0, col: 4, symbol: '♚', color: 'black' },
        { row: puzzle.queen[0], col: puzzle.queen[1], symbol: '♛', color: 'black' },
      ],
      answer: `${puzzle.queen[0]},${puzzle.queen[1]}`,
      options: [],
    };
  }
  if (gameId === 'focus-finder') {
    const symbols = ['●', '◆', '▲', '★'];
    const target = symbols[randomInt(0, symbols.length - 1)];
    const size = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 5 : 4;
    const targetIndex = randomInt(0, size * size - 1);
    const grid = Array.from({ length: size * size }, () => symbols[randomInt(0, symbols.length - 1)]);
    grid[targetIndex] = target;
    for (let index = 0; index < grid.length; index += 1) {
      if (index !== targetIndex && grid[index] === target) grid[index] = symbols[(symbols.indexOf(target) + 1) % symbols.length];
    }
    return { type: 'focus', size, prompt: `Find the one ${target}.`, grid, target, answer: String(targetIndex), options: [] };
  }
  if (gameId === 'spot-the-difference') {
    const symbols = ['●', '▲', '◆', '■'];
    const size = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 5 : 4;
    const original = Array.from({ length: size * size }, () => symbols[randomInt(0, symbols.length - 1)]);
    const differenceIndex = randomInt(0, size * size - 1);
    const changed = [...original];
    changed[differenceIndex] = symbols[(symbols.indexOf(changed[differenceIndex]) + 1) % symbols.length];
    return { type: 'difference', size, prompt: 'Click the cell that changed in the right-hand scene.', original, changed, answer: String(differenceIndex), options: [] };
  }
  if (gameId === 'color-challenge') {
    const colors = [{ name: 'Red', value: '#e0445e' }, { name: 'Blue', value: '#3978e3' }, { name: 'Green', value: '#20a779' }, { name: 'Yellow', value: '#e5aa28' }];
    const word = colors[randomInt(0, colors.length - 1)];
    let ink = colors[randomInt(0, colors.length - 1)];
    if (ink.name === word.name) ink = colors[(colors.indexOf(ink) + 1) % colors.length];
    return { type: 'stroop', prompt: `Ignore the word. Choose the ink color.`, display: word.name, displayColor: ink.value, answer: ink.name, options: colors.map((color) => color.name) };
  }
  if (gameId === 'object-hunt') {
    const objects = ['🍎', '🧸', '🚲', '🎈', '📚', '🪁', '🎒', '🍋'];
    const target = objects[randomInt(0, objects.length - 1)];
    const size = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 5 : 4;
    const targetIndex = randomInt(0, size * size - 1);
    const grid = Array.from({ length: size * size }, () => objects[randomInt(0, objects.length - 1)]);
    grid[targetIndex] = target;
    for (let index = 0; index < grid.length; index += 1) {
      if (index !== targetIndex && grid[index] === target) grid[index] = objects[(objects.indexOf(target) + 1) % objects.length];
    }
    return { type: 'object-hunt', size, prompt: `Find the ${target}.`, target, grid, answer: String(targetIndex), options: [] };
  }
  if (gameId === 'number-sequence') {
    const geometric = difficulty === 'hard' && roundNumber % 2 === 0;
    const step = randomInt(2, scale);
    const seq = geometric ? [2, 4, 8, 16] : [a, a + step, a + step * 2, a + step * 3];
    const next = geometric ? 32 : a + step * 4;
    return { type: 'number-sequence', prompt: 'Find the missing number in the sequence.', sequence: [...seq, '?'], answer: String(next), options: numericOptions(next) };
  }
  if (gameId === 'number-ninja' || gameId === 'math-sprint') {
    const expression = gameId === 'number-ninja'
      ? `${randomInt(2, 9 + Math.min(roundNumber, 10))} × ${randomInt(2, 9 + Math.min(roundNumber, 10))} + ${randomInt(2, 12 + roundNumber)}`
      : `${a} ${operation} ${b}`;
    const expressionParts = expression.split(' ');
    const computed = expressionParts.length === 5
      ? Number(expressionParts[0]) * Number(expressionParts[2]) + Number(expressionParts[4])
      : answer;
    return {
      type: gameId === 'math-sprint' ? 'math-sprint' : 'arithmetic',
      prompt: gameId === 'number-ninja' ? `Solve the two-step challenge: ${expression}` : `Sprint: ${expression} = ?`,
      answer: String(computed),
      options: numericOptions(computed),
    };
  }
  if (gameId === '2048-challenge') {
    const targetTile = difficulty === 'hard' ? 2048 : difficulty === 'medium' ? 128 : 32;
    return { type: '2048', targetTile, prompt: `Slide and combine equal tiles to reach ${targetTile}.`, answer: 'won', options: [] };
  }
  if (gameId === 'maze-runner') {
    return { type: 'maze', prompt: 'Navigate from the green start to the gold goal.', answer: 'goal', options: [] };
  }
  if (gameId === 'tower-challenge') {
    return { type: 'hanoi', prompt: 'Move every disk to the last peg. Never place a larger disk on a smaller one.', answer: 'solved', options: [] };
  }
  if (gameId === 'block-puzzle') {
    return { type: 'block-puzzle', prompt: 'Place three blocks to complete and clear a row.', answer: 'cleared', options: [] };
  }
  if (gameId === 'strategy-quest') {
    const situations = [
      { prompt: 'A storm is approaching and your team has limited supplies. What is the best first move?', options: ['Split the supplies evenly and build shelter', 'Use everything to travel faster', 'Leave the slowest teammate behind'], answer: 'Split the supplies evenly and build shelter', explanation: 'Protecting the whole team first preserves resources and future choices.' },
      { prompt: 'Your bridge is damaged and the group must cross safely. What do you do?', options: ['Test the weakest section with a light load', 'Rush everyone across together', 'Ignore the damage and save time'], answer: 'Test the weakest section with a light load', explanation: 'A small safety test reduces risk before committing the whole group.' },
      { prompt: 'You have one turn to protect a goal with two routes exposed. What is the strongest plan?', options: ['Cover the route with the least escape space', 'Chase the opponent far away', 'Leave both routes open'], answer: 'Cover the route with the least escape space', explanation: 'Prioritize the constrained route, then use the next move to cover the second.' },
    ];
    const scenario = situations[(roundNumber - 1) % situations.length];
    return { type: 'strategy', ...scenario };
  }
  if (gameId === 'reaction-rush') return { type: 'reaction', prompt: 'Wait for green. Tap only after the signal changes.', answer: 'react', options: [] };
  if (gameId === 'quick-tap') {
    const symbols = ['●', '◆', '▲', '★'];
    const target = symbols[randomInt(0, symbols.length - 1)];
    const size = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 5 : 4;
    const grid = Array.from({ length: size * size }, () => symbols[randomInt(0, symbols.length - 1)]);
    const targetIndexes = [randomInt(0, grid.length - 1), randomInt(0, grid.length - 1), randomInt(0, grid.length - 1)].filter((value, index, list) => list.indexOf(value) === index);
    targetIndexes.forEach((index) => { grid[index] = target; });
    const decoy = symbols[(symbols.indexOf(target) + 1) % symbols.length];
    grid.forEach((value, index) => {
      if (!targetIndexes.includes(index) && value === target) grid[index] = decoy;
    });
    return { type: 'quick-tap', size, prompt: `Tap all ${target} targets as quickly as you can.`, target, grid, answer: String(targetIndexes.length), targetIndexes, options: [] };
  }
  if (gameId === 'speed-sort') {
    const rule = roundNumber % 2 === 0 ? 'color' : 'shape';
    const shapes = ['●', '▲', '★'];
    const colors = [{ name: 'Violet', value: '#8067ef' }, { name: 'Teal', value: '#22b8ae' }, { name: 'Orange', value: '#e99343' }];
    const item = { shape: shapes[randomInt(0, shapes.length - 1)], color: colors[randomInt(0, colors.length - 1)] };
    const answerKey = rule === 'shape' ? item.shape : item.color.name;
    return {
      type: 'speed-sort',
      prompt: `Sort by ${rule}. Which bin does this item belong in?`,
      sortRule: rule,
      sortItem: item,
      answer: answerKey,
      options: rule === 'shape' ? shapes : colors.map((color) => color.name),
    };
  }
  if (gameId === 'quick-decision') {
    const situations = [
      { prompt: 'A deadline is in 20 minutes. One required test is failing. What should you do first?', options: ['Reproduce the failure and isolate the cause', 'Rewrite the whole feature', 'Hide the failing test'], answer: 'Reproduce the failure and isolate the cause' },
      { prompt: 'Two tasks are due today. One blocks three teammates; the other is independent. Which comes first?', options: ['Unblock the team task', 'Do the independent task first', 'Wait until someone asks'], answer: 'Unblock the team task' },
      { prompt: 'You notice a possible safety issue in a plan. What is the best immediate decision?', options: ['Pause and verify the risk', 'Continue without checking', 'Delete the notes'], answer: 'Pause and verify the risk' },
    ];
    return { type: 'quick-decision', ...situations[(roundNumber - 1) % situations.length] };
  }
  return { type: 'arithmetic', prompt: `Calculate: ${a} ${operation} ${b}`, answer: String(answer), options: numericOptions(answer) };
}

function create2048Board() {
  const board = Array(16).fill(0);
  for (let count = 0; count < 2; count += 1) {
    const empty = board.map((value, index) => value === 0 ? index : -1).filter((index) => index >= 0);
    board[empty[randomInt(0, empty.length - 1)]] = 2;
  }
  return board;
}

function slide2048(board, direction) {
  const next = [...board];
  let gained = 0;
  let changed = false;
  for (let line = 0; line < 4; line += 1) {
    const indexes = Array.from({ length: 4 }, (_, offset) => {
      if (direction === 'left') return line * 4 + offset;
      if (direction === 'right') return line * 4 + (3 - offset);
      if (direction === 'up') return offset * 4 + line;
      return (3 - offset) * 4 + line;
    });
    const values = indexes.map((index) => board[index]).filter(Boolean);
    const merged = [];
    for (let index = 0; index < values.length; index += 1) {
      if (values[index] === values[index + 1]) {
        merged.push(values[index] * 2);
        gained += values[index] * 2;
        index += 1;
      } else {
        merged.push(values[index]);
      }
    }
    while (merged.length < 4) merged.push(0);
    indexes.forEach((index, offset) => {
      if (next[index] !== merged[offset]) changed = true;
      next[index] = merged[offset];
    });
  }
  return { board: next, gained, changed };
}

function has2048Moves(board) {
  if (board.includes(0)) return true;
  return board.some((value, index) => (
    (index % 4 < 3 && value === board[index + 1])
    || (index < 12 && value === board[index + 4])
  ));
}

function GamePlayer({ game, onExit }) {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState(game.difficulty === 'easy' ? 'easy' : game.difficulty || 'medium');
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [roundNumber, setRoundNumber] = useState(1);
  const [round, setRound] = useState(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [incorrect, setIncorrect] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [sessionId, setSessionId] = useState(null);
  const [finished, setFinished] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [selectedCells, setSelectedCells] = useState([]);
  const [numberInput, setNumberInput] = useState('');
  const [memoryPreview, setMemoryPreview] = useState(true);
  const [sequenceActive, setSequenceActive] = useState(false);
  const [playbackIndex, setPlaybackIndex] = useState(-1);
  const [sequenceInput, setSequenceInput] = useState([]);
  const [cardDeck, setCardDeck] = useState([]);
  const [flippedCards, setFlippedCards] = useState([]);
  const [matchedCards, setMatchedCards] = useState([]);
  const [cardMoves, setCardMoves] = useState(0);
  const [sudokuBoard, setSudokuBoard] = useState([]);
  const [sudokuSelected, setSudokuSelected] = useState(null);
  const [sudokuMistakes, setSudokuMistakes] = useState(0);
  const [chessSelected, setChessSelected] = useState(null);
  const [tileBoard, setTileBoard] = useState([]);
  const [hanoiPegs, setHanoiPegs] = useState([]);
  const [hanoiSource, setHanoiSource] = useState(null);
  const [hanoiMoves, setHanoiMoves] = useState(0);
  const [blockBoard, setBlockBoard] = useState([]);
  const [blockShape, setBlockShape] = useState('line');
  const [blockRowsCleared, setBlockRowsCleared] = useState(0);
  const [blockPlacements, setBlockPlacements] = useState(0);
  const [tapFound, setTapFound] = useState([]);
  const [decisionSeconds, setDecisionSeconds] = useState(10);
  const [mazePosition, setMazePosition] = useState(0);
  const [mazeGrid] = useState([0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 15]);
  const [reactionReady, setReactionReady] = useState(false);
  const [reactionWaiting, setReactionWaiting] = useState(false);
  const [reactionStart, setReactionStart] = useState(0);
  const reactionTimeout = useRef(null);
  const completionStarted = useRef(false);
  const totalRounds = difficulty === 'hard' ? 8 : difficulty === 'medium' ? 6 : 5;

  useEffect(() => {
    if (!started || paused || finished) return undefined;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started, paused, finished]);

  useEffect(() => {
    if (started && !round) setRound(makeRound(game.id, difficulty, roundNumber));
  }, [started, round, game.id, difficulty, roundNumber]);

  useEffect(() => {
    if (!started || !round) return undefined;
    if (round.type === 'simon' || round.type === 'sequence-grid') {
      let nextIndex = 0;
      setSequenceInput([]);
      setSequenceActive(true);
      setPlaybackIndex(0);
      const ticker = window.setInterval(() => {
        nextIndex += 1;
        if (nextIndex >= round.sequence.length) {
          window.clearInterval(ticker);
          setPlaybackIndex(-1);
          setSequenceActive(false);
        } else {
          setPlaybackIndex(nextIndex);
        }
      }, 650);
      return () => window.clearInterval(ticker);
    }
    if (round.type === 'number-recall') {
      setNumberInput('');
      setMemoryPreview(true);
      const timeout = window.setTimeout(() => setMemoryPreview(false), 1600);
      return () => window.clearTimeout(timeout);
    }
    return undefined;
  }, [started, round]);

  useEffect(() => () => window.clearTimeout(reactionTimeout.current), []);

  const begin = async () => {
    completionStarted.current = false;
    try {
      const session = await arenaJson('/api/brain-arena/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game_id: game.id, difficulty }),
      });
      setSessionId(session.session_id);
    } catch {
      setSessionId(null);
    }
    setStarted(true);
    const firstRound = makeRound(game.id, difficulty, 1);
    setRound(firstRound);
    setScore(0);
    setCorrect(0);
    setIncorrect(0);
    setSeconds(0);
    setRoundNumber(1);
    setMazePosition(0);
    setChessSelected(null);
    setTapFound([]);
    if (game.id === 'card-match') {
      const cards = ['✦', '☾', '♧', '⬟', '♫', '❖', '☼', '⬢', '✿', '♢', '☘', '✪'].slice(0, firstRound.pairCount);
      setCardDeck([...cards, ...cards].sort(() => Math.random() - 0.5));
      setFlippedCards([]);
      setMatchedCards([]);
      setCardMoves(0);
    }
    if (game.id === 'sudoku-challenge') {
      setSudokuBoard(firstRound.givens.map((row) => [...row]));
      setSudokuMistakes(0);
      setSudokuSelected(null);
    }
    if (game.id === '2048-challenge') setTileBoard(create2048Board());
    if (game.id === 'tower-challenge') {
      const disks = difficulty === 'hard' ? 4 : difficulty === 'medium' ? 3 : 2;
      setHanoiPegs([Array.from({ length: disks }, (_, index) => disks - index), [], []]);
      setHanoiMoves(0);
      setHanoiSource(null);
    }
    if (game.id === 'block-puzzle') {
      setBlockBoard(Array(36).fill(0));
      setBlockRowsCleared(0);
      setBlockPlacements(0);
      setBlockShape('line');
    }
  };

  const complete = async (finalCorrect, finalIncorrect, finalScore) => {
    if (completionStarted.current) return;
    completionStarted.current = true;
    const accuracy = (finalCorrect + finalIncorrect) ? (finalCorrect / (finalCorrect + finalIncorrect)) * 100 : 0;
    let result = null;
    if (sessionId) {
      try {
        result = await arenaJson(`/api/brain-arena/sessions/${sessionId}/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            score: finalScore,
            accuracy,
            completion_seconds: seconds,
            correct_answers: finalCorrect,
            incorrect_answers: finalIncorrect,
            attempts: finalCorrect + finalIncorrect,
          }),
        });
      } catch {}
    }
    setFinished({
      score: finalScore,
      accuracy: Math.round(accuracy),
      correct: finalCorrect,
      incorrect: finalIncorrect,
      seconds,
      xp: result?.xp_earned || Math.round(finalScore * (difficulty === 'hard' ? 1.5 : 1)),
    });
  };

  useEffect(() => {
    if (started && game.id === 'math-sprint' && seconds >= 30 && !completionStarted.current) {
      complete(correct, incorrect, score);
    }
  }, [started, game.id, seconds, correct, incorrect, score]);

  const submitSequenceValue = (value) => {
    if (paused || sequenceActive) return;
    const nextInput = [...sequenceInput, value];
    const expected = round.sequence[sequenceInput.length];
    if (String(value) !== String(expected)) {
      answer('incorrect-sequence');
      return;
    }
    setSequenceInput(nextInput);
    if (nextInput.length === round.sequence.length) answer(round.answer);
  };

  const flipCard = (index) => {
    if (paused || flippedCards.length >= 2 || matchedCards.includes(index) || flippedCards.includes(index)) return;
    const nextFlipped = [...flippedCards, index];
    setFlippedCards(nextFlipped);
    if (nextFlipped.length < 2) return;
    const nextMoves = cardMoves + 1;
    setCardMoves(nextMoves);
    const [first, second] = nextFlipped;
    if (cardDeck[first] === cardDeck[second]) {
      const nextMatched = [...matchedCards, first, second];
      setMatchedCards(nextMatched);
      setFlippedCards([]);
      setScore((value) => value + 100);
      setFeedback('Pair matched!');
      if (nextMatched.length === cardDeck.length) {
        window.setTimeout(() => complete(cardDeck.length / 2, nextMoves - cardDeck.length / 2, Math.max(100, 1600 - nextMoves * 25)), 500);
      } else {
        window.setTimeout(() => setFeedback(''), 500);
      }
    } else {
      window.setTimeout(() => {
        setFlippedCards([]);
        setFeedback('');
      }, 750);
    }
  };

  const enterSudokuDigit = (digit) => {
    if (!sudokuSelected || !round || sudokuBoard[sudokuSelected.row][sudokuSelected.col]) return;
    const { row, col } = sudokuSelected;
    if (round.solution[row][col] !== digit) {
      setSudokuMistakes((value) => value + 1);
      setFeedback('That digit conflicts with the solution. Try another.');
      window.setTimeout(() => setFeedback(''), 700);
      return;
    }
    const nextBoard = sudokuBoard.map((line) => [...line]);
    nextBoard[row][col] = digit;
    setSudokuBoard(nextBoard);
    setFeedback('Correct placement.');
    if (nextBoard.every((line) => line.every(Boolean))) {
      window.setTimeout(() => complete(1, sudokuMistakes, Math.max(100, 500 - sudokuMistakes * 50)), 500);
    } else {
      window.setTimeout(() => setFeedback(''), 500);
    }
  };

  const handleChessSquare = (row, col) => {
    if (paused) return;
    const piece = round.pieces.find((item) => item.row === row && item.col === col);
    if (piece?.color === 'white') {
      setChessSelected({ row, col });
      return;
    }
    if (!chessSelected) return;
    const rowDistance = Math.abs(row - chessSelected.row);
    const colDistance = Math.abs(col - chessSelected.col);
    if (rowDistance === 2 && colDistance === 1 && round.pieces.some((item) => item.row === row && item.col === col && item.color === 'black')) {
      answer(`${row},${col}`);
    } else {
      setFeedback('That is not a legal knight capture. Try a highlighted knight move.');
      window.setTimeout(() => setFeedback(''), 800);
    }
  };

  const move2048 = (direction) => {
    if (paused || !tileBoard.length) return;
    const result = slide2048(tileBoard, direction);
    if (!result.changed) {
      if (!has2048Moves(tileBoard)) complete(0, 1, score);
      return;
    }
    const nextBoard = [...result.board];
    const empty = nextBoard.map((value, index) => value === 0 ? index : -1).filter((index) => index >= 0);
    if (empty.length) nextBoard[empty[randomInt(0, empty.length - 1)]] = Math.random() < 0.9 ? 2 : 4;
    setTileBoard(nextBoard);
    setScore((value) => value + result.gained);
    if (Math.max(...nextBoard) >= round.targetTile) {
      complete(1, 0, score + result.gained);
    } else if (!has2048Moves(nextBoard)) {
      complete(0, 1, score + result.gained);
    }
  };

  const moveHanoiDisk = (pegIndex) => {
    if (paused) return;
    if (hanoiSource === null) {
      if (hanoiPegs[pegIndex]?.length) setHanoiSource(pegIndex);
      return;
    }
    if (hanoiSource === pegIndex) {
      setHanoiSource(null);
      return;
    }
    const sourceStack = hanoiPegs[hanoiSource];
    const destinationStack = hanoiPegs[pegIndex];
    const movingDisk = sourceStack[sourceStack.length - 1];
    if (destinationStack.length && destinationStack[destinationStack.length - 1] < movingDisk) {
      setFeedback('A larger disk cannot sit on a smaller disk.');
      setTimeout(() => setFeedback(''), 700);
      setHanoiSource(null);
      return;
    }
    const nextPegs = hanoiPegs.map((stack) => [...stack]);
    nextPegs[hanoiSource].pop();
    nextPegs[pegIndex].push(movingDisk);
    const nextMoves = hanoiMoves + 1;
    setHanoiPegs(nextPegs);
    setHanoiMoves(nextMoves);
    setHanoiSource(null);
    if (nextPegs[2].length === nextPegs[0].length + nextPegs[1].length + nextPegs[2].length) {
      const diskCount = difficulty === 'hard' ? 4 : difficulty === 'medium' ? 3 : 2;
      complete(1, Math.max(0, nextMoves - (2 ** diskCount - 1)), Math.max(100, 700 - nextMoves * 20));
    }
  };

  const placeBlock = (index) => {
    if (paused || !blockBoard.length) return;
    const row = Math.floor(index / 6);
    const col = index % 6;
    const cells = blockShape === 'line'
      ? [[row, col], [row, col + 1], [row, col + 2]]
      : blockShape === 'square'
        ? [[row, col], [row, col + 1], [row + 1, col], [row + 1, col + 1]]
        : [[row, col], [row + 1, col], [row + 2, col]];
    if (cells.some(([r, c]) => r > 5 || c > 5 || blockBoard[r * 6 + c])) return;
    const nextBoard = [...blockBoard];
    cells.forEach(([r, c]) => { nextBoard[r * 6 + c] = 1; });
    const completedRows = Array.from({ length: 6 }, (_, r) => r).filter((r) => nextBoard.slice(r * 6, r * 6 + 6).every(Boolean));
    completedRows.forEach((r) => nextBoard.fill(0, r * 6, r * 6 + 6));
    const rowsCleared = blockRowsCleared + completedRows.length;
    const placements = blockPlacements + 1;
    setBlockBoard(nextBoard);
    setBlockRowsCleared(rowsCleared);
    setBlockPlacements(placements);
    setBlockShape(blockShape === 'line' ? 'square' : blockShape === 'square' ? 'column' : 'line');
    if (completedRows.length) setScore((value) => value + completedRows.length * 100);
    if (rowsCleared >= 3) complete(rowsCleared, Math.max(0, placements - rowsCleared), rowsCleared * 100);
  };

  const answer = (value) => {
    if (paused) return;
    const isCorrect = String(value) === String(round.answer);
    const nextCorrect = correct + (isCorrect ? 1 : 0);
    const nextIncorrect = incorrect + (isCorrect ? 0 : 1);
    const nextScore = score + (isCorrect ? 100 + Math.max(0, 25 - seconds) : 0);
    setCorrect(nextCorrect);
    setIncorrect(nextIncorrect);
    setScore(nextScore);
    const correctPattern = round.patternOptions?.find((option) => patternToken(option) === round.answer);
    const correctLabel = correctPattern
      ? `${correctPattern.shape}${correctPattern.color === patternPalette[0] ? ' in violet' : correctPattern.color === patternPalette[1] ? ' in teal' : correctPattern.color === patternPalette[2] ? ' in orange' : ' in rose'}`
      : round.answer;
    const message = isCorrect
      ? round.explanation
        ? `Correct! ${round.explanation}`
        : game.id === 'pattern-hunter'
          ? 'Correct pattern! Nice observation.'
          : 'Correct! Sharp move.'
      : game.id === 'pattern-hunter'
        ? `Not quite — the next tile is ${correctLabel}. ${round.patternHint}`
        : ['focus', 'object-hunt', 'quick-tap', 'difference'].includes(round.type)
          ? 'Not quite — keep scanning the scene for the target.'
          : ['simon', 'sequence-grid'].includes(round.type)
            ? 'Sequence broken. Watch the flashes carefully and try again next round.'
            : round.type === 'chess'
              ? 'Not quite — select the knight and make its legal capture.'
              : round.type === 'number-recall'
                ? `Not quite — the sequence was ${round.sequence.join(' ')}.`
        : round.explanation
          ? `Not quite. ${round.explanation}`
          : `Not quite — the answer was ${round.answer}.`;
    setFeedback(message);
    window.setTimeout(() => {
      setFeedback('');
      if (roundNumber >= totalRounds && game.id !== 'math-sprint') complete(nextCorrect, nextIncorrect, nextScore);
      else {
        setRoundNumber((value) => value + 1);
        setRound(makeRound(game.id, difficulty, roundNumber + 1));
        setSelectedCells([]);
      }
    }, 550);
  };

  useEffect(() => {
    if (!started || game.id !== 'quick-decision' || paused || finished || feedback) return undefined;
    let remaining = 10;
    setDecisionSeconds(remaining);
    const timer = window.setInterval(() => {
      remaining -= 1;
      setDecisionSeconds(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
        answer('time-expired');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, game.id, paused, finished, feedback, round]);

  const handleGridClick = (index, value) => {
    if (round.type === 'difference' && value === 'changed') {
      answer(String(index));
      return;
    }
    if (round.type === 'focus' || round.type === 'object-hunt') {
      answer(value === round.target ? String(index) : 'miss');
      return;
    }
    if (round.type === 'quick-tap') {
      if (value !== round.target) {
        answer('miss');
        return;
      }
      const nextFound = [...tapFound, index];
      setTapFound(nextFound);
      if (nextFound.length === round.targetIndexes.length) answer(String(nextFound.length));
      return;
    }
    if (round.type === 'sequence-grid') {
      submitSequenceValue(index);
      return;
    }
    setSelectedCells((items) => items.includes(index) ? items.filter((item) => item !== index) : [...items, index]);
  };

  const moveMaze = (step) => {
    const next = mazePosition + step;
    if (
      next < 0
      || next > 15
      || (step === 1 && mazePosition % 4 === 3)
      || (step === -1 && mazePosition % 4 === 0)
      || mazeGrid[next] === 1
    ) return;
    setMazePosition(next);
    if (next === 15) answer('goal');
  };

  useEffect(() => {
    if (!started || paused) return undefined;
    const handleKeyDown = (event) => {
      if (game.id === '2048-challenge') {
        const directions = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
        if (directions[event.key]) {
          event.preventDefault();
          move2048(directions[event.key]);
        }
      } else if (game.id === 'maze-runner') {
        const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 };
        if (Object.prototype.hasOwnProperty.call(moves, event.key)) {
          event.preventDefault();
          moveMaze(moves[event.key]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [started, paused, game.id, tileBoard, mazePosition]);

  const startReaction = () => {
    if (reactionTimeout.current || reactionWaiting || reactionReady) return;
    setReactionReady(false);
    setReactionWaiting(true);
    reactionTimeout.current = window.setTimeout(() => {
      reactionTimeout.current = null;
      setReactionReady(true);
      setReactionWaiting(false);
      setReactionStart(performance.now());
    }, randomInt(900, 2400));
  };
  const react = () => {
    if (!reactionReady) {
      window.clearTimeout(reactionTimeout.current);
      reactionTimeout.current = null;
      setReactionWaiting(false);
      setIncorrect((value) => value + 1);
      setFeedback('Too soon! Wait for green.');
      window.setTimeout(() => setFeedback(''), 600);
      return;
    }
    const responseTime = Math.round(performance.now() - reactionStart);
    setScore((value) => value + Math.max(20, 400 - responseTime));
    setCorrect((value) => value + 1);
    setFeedback(`${responseTime} ms — excellent`);
    window.setTimeout(() => {
      setFeedback('');
      if (roundNumber >= totalRounds) complete(correct + 1, incorrect, score + Math.max(20, 400 - responseTime));
      else { setRoundNumber((value) => value + 1); setReactionReady(false); setReactionWaiting(false); }
    }, 600);
  };

  const gameInstructions = {
    'memory-master': 'Watch each color flash, then tap the pads in the same order. The sequence grows every round.',
    'number-recall': 'Memorize the digits before they disappear, then enter the full sequence in order.',
    'card-match': 'Flip two cards per turn. Remember their positions and match every pair with as few moves as possible.',
    'sequence-memory': 'Watch the grid tiles light up, then reproduce the position sequence in order.',
    'pattern-hunter': 'Study the shape, color, or size pattern and choose the visual tile that completes it.',
    'logic-detective': 'Use every clue to deduce the only person who can fit the conclusion.',
    'sudoku-challenge': 'Complete the 4×4 Sudoku. Each row, column, and 2×2 box must contain 1–4 once.',
    'chess-puzzle': 'Select the white knight, then find its legal move to capture the exposed queen.',
    'focus-finder': 'Scan the grid and locate the single target symbol among the distractors.',
    'spot-the-difference': 'Compare the two symbol scenes and click the one changed cell.',
    'color-challenge': 'Ignore the written color word. Select the color of the ink instead.',
    'object-hunt': 'Find the named object hidden among the scene items.',
    'number-ninja': 'Solve a two-step mental arithmetic challenge before moving on.',
    '2048-challenge': 'Slide tiles with the arrow keys or controls. Equal values merge; reach the target tile.',
    'math-sprint': 'Solve as many arithmetic questions as possible before the 30-second sprint ends.',
    'number-sequence': 'Identify the arithmetic or geometric rule and select the missing next value.',
    'maze-runner': 'Navigate the corridors from the start to the goal. Arrow keys and on-screen controls both work.',
    'tower-challenge': 'Move the tower to the last peg, one disk at a time. Never put a larger disk on a smaller one.',
    'block-puzzle': 'Place each shape on the board and clear complete rows. Clear three rows to finish.',
    'strategy-quest': 'Read the scenario, weigh the consequences, and choose the strongest plan.',
    'reaction-rush': 'Wait for the signal to turn green, then tap immediately. Early taps count as mistakes.',
    'quick-tap': 'Tap every target symbol in the scene without hitting a distractor.',
    'speed-sort': 'Sort each symbol into the correct category. The rule switches between shape and color.',
    'quick-decision': 'Choose the best response to each time-sensitive scenario.',
  };

  if (!started) {
    return (
      <div className="arena-play-shell">
        <button className="arena-back" onClick={onExit}><ArrowLeft size={17} /> Back to Arena</button>
        <div className="arena-instructions">
          <div className="instruction-icon"><Brain /></div>
          <p>{game.category} challenge</p><h1>{game.name}</h1>
          <p className="instruction-copy">{gameInstructions[game.id]} Choose a difficulty to begin.</p>
          <div className="arena-difficulty"><span>Difficulty</span><div>{['easy', 'medium', 'hard'].map((level) => <button className={difficulty === level ? 'active' : ''} key={level} onClick={() => setDifficulty(level)}>{level}</button>)}</div></div>
          <div className="instruction-meta"><span><Timer size={17} /> {game.duration || 4} min</span><span><Target size={17} /> {game.id === 'card-match' ? `${difficulty === 'hard' ? 12 : difficulty === 'medium' ? 8 : 4} pairs` : game.id === '2048-challenge' ? `${difficulty === 'hard' ? 2048 : difficulty === 'medium' ? 128 : 32} target` : game.id === 'math-sprint' ? '30 seconds' : difficulty === 'hard' ? 8 : difficulty === 'medium' ? 6 : 5} {game.id === 'math-sprint' || game.id === '2048-challenge' || game.id === 'card-match' ? '' : 'rounds'}</span></div>
          <button className="arena-primary large" onClick={begin}><Play fill="currentColor" size={18} /> Start game</button>
        </div>
      </div>
    );
  }

  if (finished) {
    const best = Number(localStorage.getItem(`arena-best-${game.id}`) || 0);
    if (finished.score > best) localStorage.setItem(`arena-best-${game.id}`, String(finished.score));
    return (
      <div className="arena-play-shell">
        <div className="arena-results">
          <div className="result-medal"><Trophy /></div><p>Session complete</p><h1>{game.name}</h1>
          <div className="result-score">{finished.score}<span>points</span></div>
          <div className="result-grid">
            <div><span>Accuracy</span><strong>{finished.accuracy}%</strong></div><div><span>Correct</span><strong>{finished.correct}</strong></div>
            <div><span>Incorrect</span><strong>{finished.incorrect}</strong></div><div><span>Time</span><strong>{finished.seconds}s</strong></div>
            <div><span>XP earned</span><strong>+{finished.xp}</strong></div><div><span>Personal best</span><strong>{Math.max(best, finished.score)}</strong></div>
          </div>
          <div className="result-actions"><button className="arena-primary" onClick={() => window.location.reload()}><RotateCcw size={17} /> Play again</button><button className="arena-secondary" onClick={() => navigate('/brain-arena/performance')}>View performance</button><button className="arena-secondary" onClick={() => navigate('/brain-arena/explore')}>Try another</button></div>
        </div>
      </div>
    );
  }

  const sudokuGivenCount = round?.givens?.flat().filter(Boolean).length || 0;
  const gameProgress = game.id === 'card-match' && cardDeck.length
    ? matchedCards.length / cardDeck.length
    : game.id === 'sudoku-challenge' && sudokuBoard.length
      ? (sudokuBoard.flat().filter(Boolean).length - sudokuGivenCount) / Math.max(1, 16 - sudokuGivenCount)
      : game.id === 'tower-challenge' && hanoiPegs.length
        ? hanoiPegs[2].length / hanoiPegs.flat().length
        : game.id === 'block-puzzle'
          ? blockRowsCleared / 3
          : game.id === '2048-challenge' && tileBoard.length
            ? Math.min(1, Math.max(...tileBoard) / (round?.targetTile || 32))
            : game.id === 'maze-runner'
              ? mazePosition / 15
              : game.id === 'math-sprint'
                ? seconds / 30
                : roundNumber / totalRounds;
  const progressLabel = game.id === 'card-match'
    ? `Pairs ${matchedCards.length / 2}/${cardDeck.length / 2}`
    : game.id === 'sudoku-challenge'
      ? `Mistakes ${sudokuMistakes}`
      : game.id === 'tower-challenge'
        ? `Moves ${hanoiMoves}`
        : game.id === 'block-puzzle'
          ? `Rows ${blockRowsCleared}/3`
          : game.id === '2048-challenge'
            ? `Tile ${Math.max(0, ...tileBoard)} / ${round?.targetTile || 32}`
            : game.id === 'maze-runner'
              ? 'Find the exit'
              : game.id === 'math-sprint'
                ? `Question ${roundNumber}`
                : `Round ${roundNumber} of ${totalRounds}`;

  return (
    <div className="arena-play-shell">
      <div className="arena-game-header">
        <button className="arena-icon-btn" onClick={onExit}><ArrowLeft size={19} /></button>
        <div><span>{game.category}</span><h2>{game.name}</h2></div>
        <div className="game-live-score"><Timer size={16} /><strong>{game.id === 'math-sprint' ? `${Math.max(0, 30 - seconds)}s left` : `${seconds}s`}</strong><span>{score} pts</span></div>
        <button className="arena-icon-btn" onClick={() => setPaused((value) => !value)} aria-label={paused ? 'Resume' : 'Pause'}>{paused ? <Play size={17} /> : <Pause size={17} />}</button>
      </div>
      <div className="arena-round-progress"><i style={{ width: `${Math.min(100, Math.max(0, gameProgress * 100))}%` }} /></div>
      {paused ? (
        <div className="arena-paused"><Pause /><h2>Game paused</h2><button className="arena-primary" onClick={() => setPaused(false)}>Resume</button></div>
      ) : (
        <div className="arena-round">
          <p className="round-count">{progressLabel}</p>
          {feedback && <div className={feedback.startsWith('Correct') || feedback.includes('ms') ? 'game-feedback good' : 'game-feedback'}>{feedback}</div>}
          {round && (
            <>
              <h2>{round.prompt}</h2>
              {round.type === 'quick-decision' && <p className={`decision-countdown ${decisionSeconds <= 3 ? 'urgent' : ''}`}>{decisionSeconds}s to decide</p>}
              {round.type === 'logic' && <div className="logic-clues"><p>{round.clue}</p><strong>{round.question}</strong></div>}
              {round.type === 'simon' && (
                <div className="simon-board">
                  {['coral', 'violet', 'cyan', 'amber'].map((color) => (
                    <button className={`simon-pad ${color} ${round.sequence[playbackIndex] === color && sequenceActive ? 'lit' : ''}`} key={color} disabled={sequenceActive} onClick={() => submitSequenceValue(color)} aria-label={`${color} memory pad`} />
                  ))}
                  <small>{sequenceActive ? 'Watch the flashes' : `Sequence: ${sequenceInput.length}/${round.sequence.length}`}</small>
                </div>
              )}
              {round.type === 'number-recall' && (
                <div className="number-recall">
                  <div className={`recall-digits ${memoryPreview ? '' : 'hidden'}`}>{memoryPreview ? round.sequence.join(' ') : 'Sequence hidden'}</div>
                  {!memoryPreview && (
                    <form onSubmit={(event) => { event.preventDefault(); answer(numberInput.trim()); }}>
                      <input aria-label="Enter recalled digits" autoComplete="off" inputMode="numeric" maxLength={round.sequence.length} value={numberInput} onChange={(event) => setNumberInput(event.target.value.replace(/\D/g, ''))} placeholder="Enter the digits" />
                      <button className="arena-primary" type="submit">Check sequence</button>
                    </form>
                  )}
                </div>
              )}
              {round.type === 'number-sequence' && <div className="number-sequence-display">{round.sequence.map((item, index) => <b key={index}>{item}</b>)}</div>}
              {round.type === 'sequence-grid' && (
                <div className="sequence-memory-board">
                  <p>{sequenceActive ? 'Watch the highlighted tiles' : `Repeat the order: ${sequenceInput.length}/${round.sequence.length}`}</p>
                  <div className="arena-grid">
                    {Array.from({ length: 16 }, (_, index) => <button className={sequenceActive && round.sequence[playbackIndex] === index ? 'lit' : ''} key={index} disabled={sequenceActive} onClick={() => submitSequenceValue(index)} aria-label={`Memory tile ${index + 1}`} />)}
                  </div>
                </div>
              )}
              {round.type === 'card-match' && (
                <div className="card-match-board">
                  <p>Moves: {cardMoves} · Pairs: {matchedCards.length / 2}/{cardDeck.length / 2}</p>
                  <div className="card-match-grid">
                    {cardDeck.map((card, index) => {
                      const isVisible = flippedCards.includes(index) || matchedCards.includes(index);
                      return <button className={`match-card ${isVisible ? 'revealed' : ''} ${matchedCards.includes(index) ? 'matched' : ''}`} key={index} onClick={() => flipCard(index)} aria-label={isVisible ? `Card ${card}` : 'Hidden card'}>{isVisible ? card : '?'}</button>;
                    })}
                  </div>
                </div>
              )}
              {round.type === 'sudoku' && (
                <div className="sudoku-game">
                  <p>Mistakes: {sudokuMistakes}</p>
                  <div className="sudoku-board">
                    {sudokuBoard.flatMap((line, row) => line.map((value, col) => {
                      const fixed = round.givens[row][col] > 0;
                      return <button className={`${fixed ? 'fixed' : ''} ${sudokuSelected?.row === row && sudokuSelected?.col === col ? 'selected' : ''} ${(col === 1 || col === 3) ? 'box-right' : ''} ${(row === 1 || row === 3) ? 'box-bottom' : ''}`} key={`${row}-${col}`} onClick={() => !fixed && setSudokuSelected({ row, col })}>{value || ''}</button>;
                    }))}
                  </div>
                  <div className="sudoku-numbers">{[1, 2, 3, 4].map((digit) => <button key={digit} onClick={() => enterSudokuDigit(digit)}>{digit}</button>)}</div>
                </div>
              )}
              {round.type === 'chess' && (
                <div className="chess-puzzle">
                  <p>Select the white knight, then choose a legal capture square.</p>
                  <div className="chess-board">
                    {Array.from({ length: 64 }, (_, index) => {
                      const row = Math.floor(index / 8);
                      const col = index % 8;
                      const piece = round.pieces.find((item) => item.row === row && item.col === col);
                      const isTarget = chessSelected && piece?.color === 'black' && Math.abs(row - chessSelected.row) === 2 && Math.abs(col - chessSelected.col) === 1;
                      return <button className={`${(row + col) % 2 ? 'dark' : 'light'} ${chessSelected?.row === row && chessSelected?.col === col ? 'selected' : ''} ${isTarget ? 'target' : ''}`} key={index} onClick={() => handleChessSquare(row, col)}>{piece?.symbol || ''}</button>;
                    })}
                  </div>
                </div>
              )}
              {round.type === 'difference' && (
                <div className="difference-scenes">
                  <div><strong>Original</strong><div className="scene-grid" style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}>{round.original.map((item, index) => <span key={index}>{item}</span>)}</div></div>
                  <div><strong>Find the change</strong><div className="scene-grid" style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}>{round.changed.map((item, index) => <button key={index} onClick={() => answer(String(index))}>{item}</button>)}</div></div>
                </div>
              )}
              {round.type === 'focus' && (
                <div className="target-hunt-board"><div className="target-hunt-grid" style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}>{round.grid.map((item, index) => <button key={index} onClick={() => handleGridClick(index, item)}>{item}</button>)}</div></div>
              )}
              {round.type === 'object-hunt' && (
                <div className="target-hunt-board"><div className="target-hunt-grid object-scene" style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}>{round.grid.map((item, index) => <button key={index} onClick={() => handleGridClick(index, item)}>{item}</button>)}</div></div>
              )}
              {round.type === 'quick-tap' && (
                <div className="target-hunt-board">
                  <p>Targets hit: {tapFound.length}/{round.targetIndexes.length}</p>
                  <div className="target-hunt-grid" style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }}>{round.grid.map((item, index) => <button className={tapFound.includes(index) ? 'target-hit' : ''} key={index} onClick={() => handleGridClick(index, item)} disabled={tapFound.includes(index)}>{item}</button>)}</div>
                </div>
              )}
              {round.patternItems && (
                <div className="pattern-hunter">
                  <div className="pattern-hunter-heading">
                    <strong>{round.patternTitle}</strong>
                    <span>{round.patternHint}</span>
                  </div>
                  <div className="pattern-sequence" aria-label="Visual pattern sequence">
                    {round.patternItems.map((item, index) => (
                      <div className="pattern-tile" key={index} aria-label={`${item.shape} pattern tile`}>
                        <span style={{ color: item.color, fontSize: `min(48px, ${item.size}px)` }}>{item.shape}</span>
                      </div>
                    ))}
                    <div className="pattern-tile pattern-gap" aria-label="Missing pattern tile"><span>?</span></div>
                  </div>
                  <p className="pattern-select-label">Choose the next tile</p>
                  <div className="pattern-option-grid">
                    {round.patternOptions.map((option) => (
                      <button
                        className="pattern-option"
                        key={patternToken(option)}
                        aria-label={`Choose ${option.shape} pattern tile`}
                        onClick={() => answer(patternToken(option))}
                      >
                        <span style={{ color: option.color, fontSize: `min(48px, ${option.size}px)` }}>{option.shape}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {round.type === 'speed-sort' && (
                <div className="speed-sort-game">
                  <div className="sort-object"><span style={{ color: round.sortItem.color.value }}>{round.sortItem.shape}</span></div>
                  <div className="arena-answer-grid">{round.options.map((option) => <button key={option} onClick={() => answer(option)}>{option}</button>)}</div>
                </div>
              )}
              {round.type === '2048' && (
                <div className="tile-game">
                  <div className="tile-grid">{tileBoard.map((value, index) => <b key={index} className={value ? `tile tile-${Math.min(value, 2048)}` : ''}>{value || ''}</b>)}</div>
                  <div className="maze-controls"><button onClick={() => move2048('up')}>↑</button><div><button onClick={() => move2048('left')}>←</button><button onClick={() => move2048('right')}>→</button></div><button onClick={() => move2048('down')}>↓</button></div>
                </div>
              )}
              {round.type === 'maze' && (
                <div><div className="maze-grid">{mazeGrid.map((value, index) => <b key={index} className={`${value === 1 ? 'wall' : ''} ${index === mazePosition ? 'player' : ''} ${index === 15 ? 'goal' : ''}`}>{index === mazePosition ? '●' : index === 15 ? '◆' : ''}</b>)}</div>
                  <div className="maze-controls"><button onClick={() => moveMaze(-4)}>↑</button><div><button onClick={() => moveMaze(-1)}>←</button><button onClick={() => moveMaze(1)}>→</button></div><button onClick={() => moveMaze(4)}>↓</button></div></div>
              )}
              {round.type === 'hanoi' && (
                <div className="hanoi-game">
                  <p>Moves: {hanoiMoves}</p>
                  <div className="hanoi-pegs">{hanoiPegs.map((peg, pegIndex) => <button className={`hanoi-peg ${hanoiSource === pegIndex ? 'selected' : ''}`} key={pegIndex} onClick={() => moveHanoiDisk(pegIndex)}><div className="hanoi-disks">{peg.map((disk) => <i key={disk} className={`disk disk-${disk}`} />)}</div><span>Peg {pegIndex + 1}</span></button>)}</div>
                </div>
              )}
              {round.type === 'block-puzzle' && (
                <div className="block-puzzle-game">
                  <p>Rows cleared: {blockRowsCleared}/3 · Current block: {blockShape}</p>
                  <div className={`block-piece-preview ${blockShape}`} draggable="true" onDragStart={(event) => event.dataTransfer.setData('text/plain', blockShape)} aria-label={`Drag ${blockShape} piece`}>
                    {Array.from({ length: blockShape === 'square' ? 4 : 3 }, (_, index) => <i key={index} />)}
                  </div>
                  <div className="block-board">{blockBoard.map((value, index) => <button className={value ? 'filled' : ''} key={index} onClick={() => placeBlock(index)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); placeBlock(index); }} aria-label={`Block cell ${index + 1}`} />)}</div>
                  <p>Drag the piece onto the board or tap a starting cell. Clear three complete rows.</p>
                </div>
              )}
              {round.type === 'reaction' && <button className={`reaction-signal ${reactionReady ? 'ready' : reactionWaiting ? 'waiting' : ''}`} onClick={reactionReady ? react : reactionWaiting ? react : startReaction}>{reactionReady ? 'TAP NOW!' : reactionWaiting ? 'WAIT FOR GREEN' : 'Start signal'}</button>}
              {round.options.length > 0 && !['pattern-hunter', 'number-recall', 'speed-sort', 'color-challenge'].includes(game.id) && <div className="arena-answer-grid">{round.options.map((option) => <button key={option} onClick={() => answer(option)}>{option}</button>)}</div>}
              {round.type === 'stroop' && (
                <div className="stroop-round">
                  <div className="stroop-word" style={{ color: round.displayColor }}>{round.display}</div>
                  <div className="arena-answer-grid">{round.options.map((option) => <button key={option} onClick={() => answer(option)}>{option}</button>)}</div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function BrainArenaPage() {
  const { gameId, section } = useParams();
  const navigate = useNavigate();
  const game = fallbackGames.find((item) => item.id === gameId);
  if (gameId && game) return <GamePlayer game={game} onExit={() => navigate('/brain-arena')} />;
  if (section === 'explore') return <ExploreGames />;
  if (section === 'missions') return <MissionsPage />;
  if (section === 'performance') return <PerformancePage />;
  return <BrainArenaHome navigateToGame={(id) => navigate(`/brain-arena/play/${id}`)} />;
}
