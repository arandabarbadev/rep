#!/usr/bin/env node
/**
 * Construye src/data/library.json a partir del dataset free-exercise-db
 * (scripts/source/exercises.json — The Unlicense, dominio público).
 *
 * - Mapea categorías del dataset a los tipos de REP:
 *     strength/powerlifting/strongman/olympic weightlifting + "body only" → calistenia
 *     strength/powerlifting/strongman/olympic weightlifting (con equipamiento) → fuerza
 *     stretching → movilidad · cardio → cardio · plyometrics → cardio (acondicionamiento)
 * - Traduce nombres al español (frases curadas + glosario); el inglés queda como alias.
 * - Añade las listas propias de combate y cardio general.
 * - IDs deterministas: UUID v5 (RFC 4122) del id del dataset — estables entre builds,
 *   para poder re-sembrar la biblioteca sin romper referencias.
 *
 * Uso: node scripts/build-library.mjs scripts/source/exercises.json src/data/library.json
 * Uso (solo revisión): node scripts/build-library.mjs --report scripts/source/exercises.json
 */
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const arg = (n) => process.argv.find((a, i) => process.argv[i - 1] === `--${n}`) ?? null;
const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const srcPath = positional[0];
const outPath = positional[1];
const REPORT_ONLY = process.argv.includes('--report');

/* ---------- UUID v5 determinista (RFC 4122) ---------- */
const NAMESPACE = Buffer.from('7265702d-6c69-6272-617279'.replace(/-/g, ''), 'hex'); // "rep-library"
function uuidV5(name) {
  const hash = createHash('sha1').update(Buffer.concat([NAMESPACE, Buffer.from(name)])).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50; // versión 5
  hash[8] = (hash[8] & 0x3f) | 0x80; // variante RFC
  const h = hash.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/* ---------- Mapeos de campo ---------- */
const TYPE_BY_CATEGORY = {
  strength: 'fuerza',
  powerlifting: 'fuerza',
  strongman: 'fuerza',
  'olympic weightlifting': 'fuerza',
  stretching: 'movilidad',
  cardio: 'cardio',
  plyometrics: 'cardio',
};

const MUSCLE_ES = {
  abdominals: 'abdominales', abductors: 'abductores', adductors: 'aductores',
  biceps: 'bíceps', calves: 'gemelos', chest: 'pecho', forearms: 'antebrazo',
  glutes: 'glúteos', hamstrings: 'isquios', lats: 'dorsal', 'lower back': 'lumbar',
  'middle back': 'espalda media', neck: 'cuello', quadriceps: 'cuádriceps',
  shoulders: 'hombros', triceps: 'tríceps', traps: 'trapecio',
};

const EQUIPMENT_ES = {
  'medicine ball': 'balón medicinal', dumbbell: 'mancuerna', 'body only': 'peso corporal',
  bands: 'banda', kettlebells: 'kettlebell', 'foam roll': 'rodillo', cable: 'polea',
  machine: 'máquina', barbell: 'barra', 'exercise ball': 'balón suizo',
  'e-z curl bar': 'barra Z', other: 'otro', null: null,
};

/* ---------- Traductor de nombres ----------
 * 1. Extrae los portadores de equipamiento ("dumbbell bench press") y los pospone
 *    como sufijo español ("press de banca con mancuernas").
 * 2. Aplica el diccionario de FRASES (más largas primero) sobre el texto restante.
 * 3. Traduce palabra a palabra el resto con el GLOSARIO; lo desconocido pasa al informe.
 */
const EQUIPMENT_CARRIERS = [
  [/e-?z( curl)?[- ]?bar/gi, 'con barra Z'],
  [/\bt-?bar\b/gi, 'con barra T'],
  [/\bv-?bar\b/gi, 'con barra V'],
  [/\btrap bar\b/gi, 'con barra hexagonal'],
  [/\bbarbell\b/gi, 'con barra'],
  [/\bdumbbells?\b/gi, 'con mancuernas'],
  [/\bcables?\b/gi, 'en polea'],
  [/\bmachine\b/gi, 'en máquina'],
  [/\bsmith\b/gi, 'en máquina Smith'],
  [/\bkettlebells?\b/gi, 'con kettlebell'],
  [/\bmedicine balls?\b/gi, 'con balón medicinal'],
  [/\b(exercise|stability|swiss) balls?\b/gi, 'con balón suizo'],
  [/\bphysioball\b/gi, 'con balón suizo'],
  [/\bbosu balls?\b/gi, 'en Bosu'],
  [/\bbosu\b/gi, 'en Bosu'],
  [/\bbands?\b/gi, 'con banda'],
  [/\bresistance band\b/gi, 'con banda'],
  [/\bfoam roll(er)?\b/gi, 'con rodillo'],
  [/\bbodyweight\b|\bbody only\b|\bbody-up\b/gi, ''],
  [/\bsuspension\b/gi, 'en suspensión'],
  [/\blandmine\b/gi, 'con landmine'],
  [/\brack\b/gi, 'en rack'],
  [/\bplate loaded\b/gi, 'de placas'],
  [/\bballs?\b/gi, 'con balón suizo'],
];

// Frases enteras o compuestos frecuentes. Se aplican tras extraer equipamiento.
const PHRASES = [
  // press
  ['close grip bench press', 'press de banca con agarre cerrado'],
  ['close-grip bench press', 'press de banca con agarre cerrado'],
  ['reverse grip bench press', 'press de banca con agarre invertido'],
  ['incline bench press', 'press inclinado de banca'],
  ['decline bench press', 'press declinado de banca'],
  ['bench press', 'press de banca'],
  ['military press', 'press militar'],
  ['shoulder press', 'press de hombros'],
  ['overhead press', 'press sobre la cabeza'],
  ['push press', 'push press'],
  ['front press', 'press frontal'],
  ['leg press', 'press de piernas'],
  ['calf press', 'press de gemelos'],
  ['chest press', 'press de pecho'],
  ['seated press', 'press sentado'],
  ['floor press', 'press en el suelo'],
  ['arnold press', 'press Arnold'],
  ['bradford press', 'press Bradford'],
  ['cuban press', 'press cubano'],
  ['jm press', 'press JM'],
  ['pallof press', 'press Pallof'],
  ['incline press', 'press inclinado'],
  ['decline press', 'press declinado'],
  ['close-grip press', 'press con agarre cerrado'],
  ['wide-grip', 'con agarre abierto'],
  ['close-grip', 'con agarre cerrado'],
  ['reverse-grip', 'con agarre invertido'],
  // sentadillas y peso muerto
  ['front squat', 'sentadilla frontal'],
  ['hack squat', 'sentadilla hack'],
  ['sissy squat', 'sentadilla sissy'],
  ['goblet squat', 'sentadilla goblet'],
  ['overhead squat', 'sentadilla sobre la cabeza'],
  ['jump squat', 'sentadilla con salto'],
  ['split squat', 'sentadilla split'],
  ['bulgarian', 'búlgara'],
  ['pistol squat', 'sentadilla pistol'],
  ['zercher squat', 'sentadilla Zercher'],
  ['box squat', 'sentadilla en cajón'],
  ['sumo squat', 'sentadilla sumo'],
  ['wall sit', 'sentadilla contra la pared'],
  ['squat', 'sentadilla'],
  ['romanian deadlift', 'peso muerto rumano'],
  ['stiff legged deadlift', 'peso muerto de piernas rígidas'],
  ['straight legged deadlift', 'peso muerto de piernas rectas'],
  ['sumo deadlift', 'peso muerto sumo'],
  ['snatch grip deadlift', 'peso muerto con agarre de arrancada'],
  ['deadlift', 'peso muerto'],
  ['good morning', 'good morning'],
  ['hip thrust', 'hip thrust'],
  ['glute ham raise', 'elevación de glúteo e isquios'],
  ['glute-ham raise', 'elevación de glúteo e isquios'],
  ['glute-ham', 'glúteo-isquios'],
  // tirón / jalón / remo
  ['lat pulldown', 'jalón al pecho'],
  ['straight arm pulldown', 'jalón con brazos rectos'],
  ['straight-arm pulldown', 'jalón con brazos rectos'],
  ['pulldown', 'jalón'],
  ['pull-up', 'dominada'],
  ['pull-ups', 'dominadas'],
  ['pullup', 'dominada'],
  ['pullups', 'dominadas'],
  ['chin-up', 'dominada supina'],
  ['chin-ups', 'dominadas supinas'],
  ['muscle-up', 'muscle-up'],
  ['kipping', 'kipping'],
  ['inverted row', 'remo invertido'],
  ['renegade row', 'remo renegado'],
  ['bent over row', 'remo inclinado'],
  ['bent-over row', 'remo inclinado'],
  ['pendlay row', 'remo Pendlay'],
  ['single arm row', 'remo a una mano'],
  ['one-arm row', 'remo a una mano'],
  ['seated row', 'remo sentado'],
  ['upright row', 'remo al mentón'],
  ['face pull', 'face pull'],
  ['pull-over', 'pullover'],
  ['pullover', 'pullover'],
  ['pull-in', 'jalón hacia dentro'],
  ['high pull', 'tirón alto'],
  ['pull', 'tirón'],
  ['row', 'remo'],
  ['rows', 'remos'],
  // empuje / flexiones
  ['push-up', 'flexión'],
  ['push-ups', 'flexiones'],
  ['pushup', 'flexión'],
  ['pushups', 'flexiones'],
  ['push-off', 'impulso'],
  ['clap push-up', 'flexión con palmada'],
  ['handstand push-up', 'flexión en pino'],
  ['push down', 'empuje hacia abajo'],
  ['pushdown', 'empuje hacia abajo'],
  ['push', 'empuje'],
  // fondos / abdominales
  ['chest dip', 'fondo de pecho'],
  ['triceps dip', 'fondo de tríceps'],
  ['dip', 'fondo'],
  ['dips', 'fondos'],
  ['sit-up', 'abdominal'],
  ['sit-ups', 'abdominales'],
  ['crunch', 'crunch'],
  ['crunches', 'crunch'],
  ['reverse crunch', 'crunch invertido'],
  ['plank', 'plancha'],
  ['russian twist', 'giro ruso'],
  ['twist', 'giro'],
  ['twists', 'giros'],
  ['dead bug', 'dead bug'],
  ['superman', 'superman'],
  ['windmill', 'molino'],
  ['windmills', 'molinos'],
  ['hollow hold', 'hollow'],
  ['hollow', 'hollow'],
  ['l-sit', 'L-sit'],
  ['v-up', 'V-up'],
  ['v-ups', 'V-ups'],
  ['sit through', 'salida de cadera'],
  // hombro / brazo
  ['lateral raise', 'elevación lateral'],
  ['front raise', 'elevación frontal'],
  ['rear delt raise', 'elevación de deltoide posterior'],
  ['rear-delt', 'deltoide posterior'],
  ['leg raise', 'elevación de piernas'],
  ['leg raises', 'elevación de piernas'],
  ['calf raise', 'elevación de gemelos'],
  ['raises', 'elevaciones'],
  ['raise', 'elevación'],
  ['shoulder shrug', 'encogimiento de hombros'],
  ['shrug', 'encogimiento'],
  ['shrugs', 'encogimientos'],
  ['fly', 'apertura'],
  ['flyes', 'aperturas'],
  ['flye', 'apertura'],
  ['cable crossover', 'cruce en polea'],
  ['crossover', 'cruce'],
  ['skull crusher', 'press francés'],
  ['skullcrusher', 'press francés'],
  ['triceps extension', 'extensión de tríceps'],
  ['triceps pushdown', 'empuje de tríceps'],
  ['kickback', 'patada trasera'],
  ['kickbacks', 'patadas traseras'],
  ['kick back', 'patada trasera'],
  ['hammer curl', 'curl martillo'],
  ['preacher curl', 'curl predicador'],
  ['concentration curl', 'curl concentrado'],
  ['zottman', 'Zottman'],
  ['reverse curl', 'curl invertido'],
  ['curl', 'curl'],
  ['curls', 'curl'],
  ['wrist curl', 'curl de muñeca'],
  ['wrist roller', 'rodillo de muñeca'],
  ['pinch', 'pellizco'],
  ['grip', 'agarre'],
  ['hammer', 'martillo'],
  ['supination', 'supinación'],
  ['pronation', 'pronación'],
  // pierna / cadera
  ['leg extension', 'extensión de cuádriceps'],
  ['leg extensions', 'extensión de cuádriceps'],
  ['leg curl', 'curl femoral'],
  ['back extension', 'extensión de espalda'],
  ['hyperextension', 'hiperextensión'],
  ['hyperextensions', 'hiperextensión'],
  ['glute kickback', 'patada de glúteo'],
  ['lunge', 'zancada'],
  ['lunges', 'zancadas'],
  ['side lunge', 'zancada lateral'],
  ['walking lunge', 'zancada caminando'],
  ['step-up', 'subida al cajón'],
  ['step-ups', 'subidas al cajón'],
  ['step up', 'subida al cajón'],
  ['bulgarian lunge', 'zancada búlgara'],
  ['calf', 'gemelo'],
  ['calves', 'gemelos'],
  ['hip flexor', 'flexor de cadera'],
  ['hip', 'cadera'],
  ['pelvic tilt', 'retroversión pélvica'],
  ['pelvic', 'pélvico'],
  ['pelvis', 'pelvis'],
  ['glute', 'glúteo'],
  ['glutes', 'glúteos'],
  ['butt', 'glúteo'],
  ['hamstring', 'isquios'],
  ['ham', 'isquios'],
  ['thigh', 'muslo'],
  ['quad', 'cuádriceps'],
  ['quads', 'cuádriceps'],
  ['quadriceps', 'cuádriceps'],
  ['groin', 'ingle'],
  ['adductor', 'aductor'],
  ['abductor', 'abductor'],
  ['abduction', 'abducción'],
  ['abductions', 'abducciones'],
  ['adduction', 'aducción'],
  ['adductions', 'aducciones'],
  ['abductors', 'abductores'],
  ['adductors', 'aductores'],
  ['ankle', 'tobillo'],
  ['heel', 'talón'],
  ['achilles', 'tendón de Aquiles'],
  ['soleus', 'sóleo'],
  ['gastrocnemius', 'gemelo'],
  ['tibialis', 'tibial'],
  ['peroneals', 'peroneos'],
  ['iliotibial', 'cintilla iliotibial'],
  ['piriformis', 'piriforme'],
  ['sciatic', 'ciático'],
  ['knee', 'rodilla'],
  ['knees', 'rodillas'],
  ['leg over', 'pierna cruzada'],
  ['leg', 'pierna'],
  ['legs', 'piernas'],
  // espalda / torso
  ['back', 'espalda'],
  ['lat', 'dorsal'],
  ['lats', 'dorsales'],
  ['latissimus', 'dorsal ancho'],
  ['trap', 'trapecio'],
  ['traps', 'trapecios'],
  ['rhomboids', 'romboides'],
  ['scapular', 'escapular'],
  ['spinal', 'espinal'],
  ['spine', 'columna'],
  ['erectors', 'erectores'],
  ['neck', 'cuello'],
  ['torso', 'torso'],
  ['sternum', 'esternón'],
  ['core', 'core'],
  ['stomach', 'abdomen'],
  ['oblique', 'oblicuo'],
  ['obliques', 'oblicuos'],
  ['abdominal', 'abdominal'],
  ['ab', 'abdominal'],
  ['abs', 'abdominales'],
  ['abductor', 'abductor'],
  ['deltoid', 'deltoide'],
  ['delt', 'deltoide'],
  ['delts', 'deltoides'],
  ['brachialis', 'braquial'],
  ['bicep', 'bíceps'],
  ['biceps', 'bíceps'],
  ['tricep', 'tríceps'],
  ['triceps', 'tríceps'],
  ['forearm', 'antebrazo'],
  ['forearms', 'antebrazos'],
  ['flexor', 'flexor'],
  ['flexors', 'flexores'],
  ['flexion', 'flexión'],
  ['extension', 'extensión'],
  ['extensions', 'extensiones'],
  ['external rotation', 'rotación externa'],
  ['internal rotation', 'rotación interna'],
  ['rotation', 'rotación'],
  ['rotations', 'rotaciones'],
  ['shoulder', 'hombro'],
  ['shoulders', 'hombros'],
  ['chest', 'pecho'],
  ['arm', 'brazo'],
  ['arms', 'brazos'],
  ['elbow', 'codo'],
  ['elbows', 'codos'],
  ['wrist', 'muñeca'],
  ['wrists', 'muñecas'],
  ['finger', 'dedo'],
  ['fingers', 'dedos'],
  ['handstand', 'pino'],
  ['hand', 'mano'],
  ['hands', 'manos'],
  ['handed', 'mano'],
  ['head', 'cabeza'],
  ['face', 'cara'],
  ['jaw', 'mandíbula'],
  ['foot', 'pie'],
  ['feet', 'pies'],
  ['toe', 'pie'],
  ['toes', 'pies'],
  ['toe touchers', 'toques de pies'],
  ['touchers', 'toques'],
  ['touches', 'toques'],
  ['touch', 'toque'],
  ['hug', 'abrazo'],
  ['squeeze', 'contracción'],
  ['squeezes', 'contracciones'],
  // posiciones / calificadores
  ['incline', 'inclinado'],
  ['decline', 'declinado'],
  ['seated', 'sentado'],
  ['standing', 'de pie'],
  ['lying', 'tumbado'],
  ['supine', 'boca arriba'],
  ['prone', 'boca abajo'],
  ['side lying', 'de lado'],
  ['side-lying', 'de lado'],
  ['kneeling', 'de rodillas'],
  ['bent over', 'inclinado'],
  ['bent-over', 'inclinado'],
  ['bent arm', 'con brazo flexionado'],
  ['bent-arm', 'con brazo flexionado'],
  ['bent knee', 'con rodilla flexionada'],
  ['bent-knee', 'con rodilla flexionada'],
  ['bent', 'flexionado'],
  ['stiff legged', 'con piernas rígidas'],
  ['stiff-legged', 'con piernas rígidas'],
  ['stiff', 'rígido'],
  ['straight arm', 'con brazos rectos'],
  ['straight-arm', 'con brazos rectos'],
  ['straight legged', 'de piernas rectas'],
  ['straight-legged', 'de piernas rectas'],
  ['single leg', 'a una pierna'],
  ['single-leg', 'a una pierna'],
  ['one leg', 'a una pierna'],
  ['one-leg', 'a una pierna'],
  ['one legged', 'a una pierna'],
  ['single arm', 'a una mano'],
  ['single-arm', 'a una mano'],
  ['one arm', 'a una mano'],
  ['one-arm', 'a una mano'],
  ['two arm', 'a dos manos'],
  ['two-arm', 'a dos manos'],
  ['two dumbbell', 'con dos mancuernas'],
  ['alternating', 'alterno'],
  ['alternate', 'alterno'],
  ['wide', 'abierto'],
  ['narrow', 'cerrado'],
  ['close', 'cerrado'],
  ['rear', 'posterior'],
  ['front', 'frontal'],
  ['side', 'lateral'],
  ['lateral', 'lateral'],
  ['laterals', 'laterales'],
  ['upper', 'superior'],
  ['lower', 'inferior'],
  ['middle', 'media'],
  ['mid', 'media'],
  ['inner', 'interno'],
  ['outer', 'externo'],
  ['external', 'externo'],
  ['internal', 'interno'],
  ['overhead', 'sobre la cabeza'],
  ['over', 'sobre'],
  ['press', 'press'],
  ['bar', 'barra'],
  ['long', 'largo'],
  ['short', 'corto'],
  ['split', 'split'],
  ['leap', 'salto'],
  ['point', 'punto'],
  ['upright', 'vertical'],
  ['underhand', 'supino'],
  // vacío restante del informe
  ['power', 'de potencia'],
  ['powerlifting', 'powerlifting'],
  ['hang', 'colgada'],
  ['drag', 'arrastre'],
  ['step ups', 'subidas al cajón'],
  ['step', 'paso'],
  ['blocks', 'bloques'],
  ['bend', 'inclinación'],
  ['body', 'cuerpo'],
  ['attachment', 'accesorio'],
  ['iron cross', 'cruz de hierro'],
  ['iron crosses', 'cruces de hierro'],
  ['iron', 'de hierro'],
  ['chin', 'mentón'],
  ['chins', 'dominadas'],
  ['preacher', 'predicador'],
  ['one', 'una'],
  ['straight', 'recta'],
  ['trainer', 'trainer'],
  ['crawl', 'crawl'],
  ['concentration', 'concentrado'],
  ['deficit', 'con déficit'],
  ['version', 'versión'],
  ['facing', 'mirando'],
  ['halo', 'halo'],
  ['olympic', 'olímpico'],
  ['swing', 'swing'],
  ['slam', 'slam'],
  ['turkish', 'turco'],
  ['rickshaw', 'rickshaw'],
  ['world', 'del mundo'],
  ['greatest', 'el mejor'],
  ['round the world', 'alrededor del mundo'],
  ['stride', 'zancada'],
  ['all fours', 'en cuatro apoyos'],
  ['all', 'todas'],
  ['axle', 'Axle'],
  ['guillotine', 'guillotina'],
  ['bottoms up', 'bottoms-up'],
  ['butt ups', 'elevaciones de glúteo'],
  ['judo', 'judo'],
  ['flip', 'voltereta'],
  ['russian', 'ruso'],
  ['russian twists', 'giros rusos'],
  ['catch', 'recepción'],
  ['bell', 'campana'],
  ['cocoons', 'cocoons'],
  ['crucifix', 'crucifijo'],
  ['dancer', 'de la bailarina'],
  ['child', 'del niño'],
  ['runner', 'de corredor'],
  ['conan', 'de Conan'],
  ['donkey', 'donkey'],
  ['db', 'DB'],
  ['no', 'sin'],
  ['it band', 'cintilla iliotibial'],
  ['it', ''],
  ['wipers', 'limpiaparabrisas'],
  ['latissimus dorsi', 'dorsal ancho'],
  ['dorsi', 'dorsal'],
  ['london', 'London'],
  ['looking', 'mirando'],
  ['at', 'al'],
  ['ceiling', 'techo'],
  ['military', 'militar'],
  ['mixed', 'mixto'],
  ['moving', 'en movimiento'],
  ['claw', 'garra'],
  ['on your back', 'boca arriba'],
  ['para', 'para'],
  ['otis up', 'otis-up'],
  ['platform', 'plataforma'],
  ['plie', 'plié'],
  ['ring', 'anillas'],
  ['rocking', 'con balanceo'],
  ['rowing', 'remo ergómetro'],
  ['good mornings', 'good morning'],
  ['skating', 'patinaje'],
  ['movers', 'discos'],
  ['towel', 'toalla'],
  ['mill', 'escaladora'],
  ['vacuum', 'vacuum'],
  ['tate', 'Tate'],
  ['trail', 'trail'],
  ['grab', 'agarrada'],
  ['wind', ''],
  ['gironda', 'Gironda'],
  ['groiners', 'groiners'],
  ['anti', 'anti'],
  ['gravity', 'gravedad'],
  ['plyo', 'pliométrico'],
  // frases del repaso de calidad
  ['air bike', 'bicicleta al aire'],
  ['bench dips', 'fondos en banco'],
  ['leg tucks', 'encogimientos de piernas'],
  ['leg tuck', 'encogimiento de piernas'],
  ['butt lift', 'elevación de glúteo'],
  ['heel touchers', 'toques de talón'],
  ['chest push', 'empuje de pecho'],
  ['ab roller', 'rueda abdominal'],
  ['ab rollout', 'rollout abdominal'],
  ['snatch pull', 'tirón de arrancada'],
  ['snatch balance', 'equilibrio de arrancada'],
  ['snatch shrug', 'encogimiento de arrancada'],
  ['snatch deadlift', 'peso muerto de arrancada'],
  ['wide stance', 'posición ancha'],
  ['narrow stance', 'posición cerrada'],
  ['rocket jump', 'salto cohete'],
  ['stance', 'posición'],
  ['side plank', 'plancha lateral'],
  ['with no', 'sin'],
  ['off of a', ''],
  ['off of', ''],
  ['hyperextension bench', 'banco de hiperextensión'],
  ['hand positions', 'posición de manos'],
  ['push-up wide', 'flexión abierta'],
  ['push-up medium', 'flexión media'],
  ['hip raise', 'elevación de cadera'],
  ['body tricep press', 'press de tríceps con peso corporal'],
  ['on the floor', 'en el suelo'],
  ['legs on exercise ball', 'piernas sobre balón suizo'],
  ['flat bench', 'banco plano'],
  ['side jackknife', 'navaja lateral'],
  ['frog sit-ups', 'abdominales de rana'],
  ['frog sit-up', 'abdominal de rana'],
  ['knee tuck jump', 'salto con rodillas al pecho'],
  ['box skip', 'saltos al cajón'],
  ['catch and overhead throw', 'recepción y lanzamiento sobre la cabeza'],
  ['heavy bag thrust', 'empuje al saco'],
  ['prowler sprint', 'esprint con Prowler'],
  ['sledgehammer swings', 'swing con mazo'],
  ['sledgehammer swing', 'swing con mazo'],
  ['side to side', 'de lado a lado'],
  ['box shuffle', 'paso lateral en cajón'],
  ['with a twist', 'con giro'],
  ['weighted sit-ups', 'abdominales con lastre'],
  ['axle deadlift', 'peso muerto con barra Axle'],
  ['keg load', 'carga de barril'],
  ['sandbag load', 'carga de bolsa de arena'],
  ['prone manual hamstring', 'estiramiento manual de isquios boca abajo'],
  ['from the hang position', 'desde posición colgada'],
  ['below knees', 'por debajo de las rodillas'],
  ['hop progression', 'progresión de salto'],
  ['stride jump', 'salto con zancada'],
  ['diagonal bound', 'brinco diagonal'],
  // últimas palabras sueltas del informe
  ['arnold', 'Arnold'],
  ['bradford', 'Bradford'],
  ['zercher', 'Zercher'],
  ['sumo', 'sumo'],
  ['muscle snatch', 'arrancada de fuerza'],
  ['dead clean', 'cargada desde parada'],
  ['hack squats', 'sentadillas hack'],
  ['sit squats', 'sentadillas sentadas'],
  ['bench to skull crusher', 'de banca a press francés'],
  ['close and wide hand positions', 'posición de manos cerrada y abierta'],
  ['push-up wide', 'flexión abierta'],
  ['push-up medium', 'flexión media'],
  ['hip raise', 'elevación de cadera'],
  ['body tricep press', 'press de tríceps con peso corporal'],
  ['on the floor', 'en el suelo'],
  ['legs on exercise ball', 'piernas sobre balón suizo'],
  // últimas del informe
  ['two', 'dos'],
  ['legged', 'a una pierna'],
  ['presses', 'press'],
  ['car', 'coche'],
  ['handle', 'asa'],
  ['intermediate', 'intermedio'],
  ['exercise', 'ejercicio'],
  ['jammer', 'jammer'],
  ['pin', 'en soportes'],
  ['pins', 'en soportes'],
  ['legged', 'a una pierna'],
  ['overhand', 'prono'],
  ['pronated', 'prono'],
  ['supinated', 'supino'],
  ['reverse', 'invertido'],
  ['forward', 'hacia delante'],
  ['backward', 'hacia atrás'],
  ['downward', 'hacia abajo'],
  ['upward', 'hacia arriba'],
  ['diagonal', 'diagonal'],
  ['vertical', 'vertical'],
  ['linear', 'lineal'],
  ['elevated', 'elevado'],
  ['flat', 'plano'],
  ['weighted', 'con lastre'],
  ['assisted', 'asistido'],
  ['suspended', 'en suspensión'],
  ['hanging', 'colgado'],
  ['isometric', 'isométrico'],
  ['iso', 'isométrico'],
  ['dynamic', 'dinámico'],
  ['half', 'media'],
  ['full', 'completa'],
  ['partials', 'parciales'],
  ['partial', 'parcial'],
  ['parallel', 'paralelo'],
  ['stability', 'estabilidad'],
  ['balance', 'equilibrio'],
  ['inverted', 'invertido'],
  ['extended', 'extendido'],
  ['cross body', 'cruzado'],
  ['cross-body', 'cruzado'],
  ['crosses', 'cruces'],
  ['cross', 'cruce'],
  ['neutral', 'neutro'],
  ['palms up', 'palmas arriba'],
  ['palms-down', 'palmas abajo'],
  ['palms down', 'palmas abajo'],
  ['palms-in', 'palmas hacia dentro'],
  ['palms in', 'palmas hacia dentro'],
  ['palms-up', 'palmas arriba'],
  ['palms', 'palmas'],
  ['palm up', 'palma arriba'],
  ['palm-in', 'palma hacia dentro'],
  ['palm-up', 'palma arriba'],
  ['palm', 'palma'],
  ['cambered', 'curvado'],
  ['open', 'abierto'],
  ['apart', 'separadas'],
  ['against', 'contra'],
  ['around', 'alrededor'],
  ['behind', 'detrás'],
  ['below', 'debajo'],
  ['above', 'encima'],
  ['across', 'a través'],
  ['through', 'a través'],
  ['between', 'entre'],
  ['into', 'hacia'],
  ['from', 'desde'],
  ['with', 'con'],
  ['and', 'y'],
  ['or', 'o'],
  ['on', 'en'],
  ['in', 'en'],
  ['of', 'de'],
  ['the', ''],
  ['your', ''],
  ['a', ''],
  ['an', ''],
  ['to', 'a'],
  ['off', ''],
  // halterofilia / strongman / variedades
  ['clean and jerk', 'cargada y envión'],
  ['power clean', 'cargada de potencia'],
  ['hang clean', 'cargada colgada'],
  ['clean', 'cargada'],
  ['jerk', 'envión'],
  ['snatch', 'arrancada'],
  ['turkish get up', 'levantamiento turco'],
  ['get-up', 'levantamiento turco'],
  ['get up', 'levantamiento turco'],
  ['farmers walk', 'paseo del granjero'],
  ['farmer\'s walk', 'paseo del granjero'],
  ['farmers\'s walk', 'paseo del granjero'],
  ['suitcase carry', 'paseo de maleta'],
  ['carry', 'paseo'],
  ['tire flip', 'volteo de neumático'],
  ['tire', 'neumático'],
  ['atlas stones', 'piedras atlas'],
  ['atlas stone', 'piedra atlas'],
  ['stone', 'piedra'],
  ['stones', 'piedras'],
  ['keg', 'barril'],
  ['yoke', 'yugo'],
  ['sled', 'trineo'],
  ['prowler', 'Prowler'],
  ['sledgehammer', 'mazo'],
  ['sandbag', 'bolsa de arena'],
  ['log', 'tronco'],
  ['chain', 'cadena'],
  ['chains', 'cadenas'],
  ['strap', 'correa'],
  ['straps', 'correas'],
  ['harness', 'arnés'],
  ['wheel', 'rueda'],
  ['roller', 'rodillo'],
  ['rollout', 'rollout'],
  ['rollouts', 'rollout'],
  ['roll out', 'rollout'],
  ['swiss', 'suizo'],
  ['jefferson', 'Jefferson'],
  ['conan', 'de Conan'],
  ['circus', 'de circo'],
  ['spell caster', 'Spell Caster'],
  ['caster', 'Spell Caster'],
  ['shotgun', 'escopeta'],
  ['rocket', 'cohete'],
  ['rocky', 'de Rocky'],
  ['gorilla', 'gorila'],
  ['monster', 'monstruo'],
  ['frog', 'rana'],
  ['bear', 'oso'],
  ['bird', 'pájaro'],
  ['cat', 'gato'],
  ['cobra', 'cobra'],
  ['crab', 'cangrejo'],
  ['spider', 'araña'],
  ['scorpion', 'escorpión'],
  ['star', 'estrella'],
  ['ship', 'barco'],
  ['stork', 'cigüeña'],
  ['locust', 'langosta'],
  ['worm', 'gusano'],
  ['inchworm', 'gusano'],
  ['sphinx', 'esfinge'],
  ['seal', 'foca'],
  ['child\'s pose', 'postura del niño'],
  ['child\'s', 'del niño'],
  ['dancer\'s', 'de la bailarina'],
  ['runner\'s', 'de corredor'],
  ['world\'s', 'del mundo'],
  ['worlds', 'del mundo'],
  ['pose', 'postura'],
  ['pirate', 'pirata'],
  ['frankenstein', 'frankenstein'],
  ['jefferson curl', 'curl Jefferson'],
  ['janda', 'Janda'],
  ['jackknife', 'navaja'],
  ['butterfly', 'mariposa'],
  ['bug', 'bicho'],
  ['scissor', 'tijeras'],
  ['scissors', 'tijeras'],
  ['flutter', 'aleteo'],
  ['kick', 'patada'],
  ['kicks', 'patadas'],
  ['tuck jump', 'salto con rodillas al pecho'],
  ['tuck', 'encogimiento'],
  ['tucks', 'encogimientos'],
  ['bound', 'brinco'],
  ['hops', 'saltos'],
  ['hop', 'salto'],
  ['box jump', 'salto al cajón'],
  ['depth jump', 'salto en profundidad'],
  ['broad jump', 'salto horizontal'],
  ['vertical jump', 'salto vertical'],
  ['jump rope', 'saltar cuerda'],
  ['rope skipping', 'saltar cuerda'],
  ['skipping', 'saltar cuerda'],
  ['jump', 'salto'],
  ['jumping', 'con salto'],
  ['hurdle', 'valla'],
  ['box', 'cajón'],
  ['boxes', 'cajones'],
  ['bench', 'banco'],
  ['board', 'tabla'],
  ['floor', 'suelo'],
  ['wall', 'pared'],
  ['chair', 'silla'],
  ['cone', 'cono'],
  ['hurdles', 'vallas'],
  ['stairs', 'escaleras'],
  ['stairmaster', 'Stairmaster'],
  ['stair', 'escalón'],
  ['treadmill', 'cinta'],
  ['elliptical', 'elíptica'],
  ['bicycling', 'bici'],
  ['bicycle', 'bici'],
  ['bike', 'bici'],
  ['stationary', 'estática'],
  ['recumbent', 'reclinada'],
  ['running', 'correr'],
  ['run', 'carrera'],
  ['sprint', 'esprint'],
  ['sprints', 'esprints'],
  ['jogging', 'trote'],
  ['walk', 'caminar'],
  ['walking', 'caminando'],
  ['shuffle', 'paso lateral'],
  ['skip', 'saltar'],
  ['carioca', 'carioca'],
  ['crossover step', 'paso cruzado'],
  ['backpedal', 'retroceso'],
  ['climb', 'escalada'],
  ['climbers', 'escaladores'],
  ['mountain climbers', 'escaladores'],
  ['mountain', 'montaña'],
  ['thruster', 'thruster'],
  ['burpee', 'burpee'],
  ['burpees', 'burpees'],
  ['wood chop', 'leñador'],
  ['chop', 'tajo'],
  ['battling ropes', 'cuerdas de batalla'],
  ['battle ropes', 'cuerdas de batalla'],
  ['ropes', 'cuerdas'],
  ['rope', 'cuerda'],
  ['bag', 'saco'],
  ['heavy', 'pesado'],
  ['leverage', 'de palanca'],
  ['lever', 'palanca'],
  ['load', 'de carga'],
  ['loaded', 'de placas'],
  ['plate', 'disco'],
  ['plates', 'discos'],
  ['pins', 'pesas'],
  ['pin', 'pesa'],
  ['pulley', 'polea'],
  ['high pulley', 'polea alta'],
  ['low pulley', 'polea baja'],
  ['high', 'alto'],
  ['low', 'bajo'],
  ['range of motion', 'rango de movimiento'],
  ['range-of-motion', 'rango de movimiento'],
  ['range', 'rango'],
  ['motion', 'movimiento'],
  ['position', 'posición'],
  ['positions', 'posiciones'],
  ['stance', 'posición'],
  ['style', 'estilo'],
  ['series', 'serie'],
  ['progression', 'progresión'],
  ['response', 'respuesta'],
  ['multiple', 'múltiple'],
  ['single', 'simple'],
  ['double', 'doble'],
  ['quick', 'rápido'],
  ['fast', 'rápido'],
  ['speed', 'de velocidad'],
  ['medium', 'medio'],
  ['advanced', 'avanzado'],
  ['natural', 'natural'],
  ['artificial', 'artificial'],
  ['freehand', 'a mano libre'],
  ['free', 'libre'],
  ['manual', 'manual'],
  ['resistance', 'de resistencia'],
  ['release', 'liberación'],
  ['return', 'retorno'],
  ['start', 'de salida'],
  ['technique', 'de técnica'],
  ['acceleration', 'de aceleración'],
  ['drill', 'ejercicio'],
  ['drivers', 'conductores'],
  ['delivery', 'de entrega'],
  ['pass', 'pase'],
  ['figure', 'de ocho'],
  ['four', 'cuatro'],
  ['fours', 'cuatro'],
  ['circling', 'círculos'],
  ['circles', 'círculos'],
  ['circle', 'círculo'],
  ['clock', 'de reloj'],
  ['compass', 'de brújula'],
  ['bat', 'de bate'],
  ['golf', 'de golf'],
  ['tennis', 'de tenis'],
  ['wood', 'de madera'],
  ['axe', 'de hacha'],
  ['lift', 'elevación'],
  ['lifts', 'elevaciones'],
  ['lever', 'palanca'],
  ['pyramid', 'piramidal'],
  ['svend', 'Svend'],
  ['scaption', 'scaption'],
  ['cambered', 'curvado'],
  ['cambered bar', 'barra curvada'],
  ['fallout', 'caída'],
  ['tilt', 'inclinación'],
  ['tilts', 'inclinaciones'],
  ['bridge', 'puente'],
  ['bridges', 'puentes'],
  ['bug', 'bicho'],
  ['stretch', 'estiramiento'],
  ['smr', 'SMR'],
  ['tract', ''],
  ['slide', 'deslizamiento'],
  ['slides', 'deslizamientos'],
  ['saw', 'sierra'],
  ['see-saw', 'balancín'],
  ['seesaw', 'balancín'],
  ['air', 'al aire'],
  ['airborne', 'en el aire'],
  ['up', 'arriba'],
  ['down', 'abajo'],
  ['heaving', 'de empuje'],
  ['keg toss', 'lanzamiento de barril'],
  ['toss', 'lanzamiento'],
  ['throw', 'lanzamiento'],
  ['throws', 'lanzamientos'],
  ['scoop', 'recogida'],
  ['drop', 'de caída'],
  ['thrust', 'empuje'],
  ['leverage', 'palanca'],
  ['self assisted', 'autoasistido'],
  ['self-assisted', 'autoasistido'],
  ['assisted', 'asistido'],
  ['both feet', 'a dos pies'],
  ['fingers', 'dedos'],
  ['handstand', 'pino'],
  ['planche', 'planche'],
  ['lever', 'palanca'],
  ['flag', 'bandera'],
  ['straddle', 'straddle'],
  ['pike', 'pike'],
  ['point', 'de puntas'],
  ['pointed', 'de puntas'],
  ['flexed', 'flexionado'],
  ['flex', 'flexión'],
  ['posterior', 'posterior'],
  ['anterior', 'anterior'],
  ['lateral', 'lateral'],
];

/* ---------- Lista propia: combate y cardio general (pliego) ---------- */
// Cardio del dataset que repite concepto con los curados: se excluye al importar
// (la lista curada gana: nombres limpios y equipamiento propio).
const DEDUPE_BY_EN = new Set([
  'Bicycling', 'Bicycling, Stationary', 'Running', 'Rowing', 'Rowing, Stationary',
  'Elliptical', 'Elliptical Trainer', 'Jumping Rope', 'Rope Jumping', 'Skipping',
]);

const CURATED = [
  // Combate — el dataset apenas cubre boxeo
  { name: 'Golpeo al saco', nameEn: 'heavy bag work', type: 'combate', muscleGroup: 'cuerpo completo', equipment: 'saco' },
  { name: 'Sombra', nameEn: 'shadowboxing', type: 'combate', muscleGroup: 'cuerpo completo', equipment: null },
  { name: 'Sparring', nameEn: 'sparring', type: 'combate', muscleGroup: 'cuerpo completo', equipment: null },
  { name: 'Cuerda', nameEn: 'jump rope', type: 'combate', muscleGroup: 'cuerpo completo', equipment: 'cuerda' },
  { name: 'Trabajo de pads', nameEn: 'pad work', type: 'combate', muscleGroup: 'cuerpo completo', equipment: 'pads' },
  // Cardio general
  { name: 'Correr', nameEn: 'running', type: 'cardio', muscleGroup: 'cuerpo completo', equipment: null },
  { name: 'Bici', nameEn: 'cycling', type: 'cardio', muscleGroup: 'cuerpo completo', equipment: 'bici' },
  { name: 'Remo', nameEn: 'rowing', type: 'cardio', muscleGroup: 'cuerpo completo', equipment: 'remo' },
  { name: 'Elíptica', nameEn: 'elliptical', type: 'cardio', muscleGroup: 'cuerpo completo', equipment: 'elíptica' },
  { name: 'Caminata inclinada', nameEn: 'incline walk', type: 'cardio', muscleGroup: 'cuerpo completo', equipment: 'cinta' },
  { name: 'HIIT', nameEn: 'high intensity intervals', type: 'cardio', muscleGroup: 'cuerpo completo', equipment: null },
];

/* ---------- Reordenación española ----------
 * El traductor preserva el orden inglés («Inclinado flexión», «A una mano remo»).
 * El español quiere el núcleo primero: «Flexión inclinada», «Remo a una mano».
 * Reglas:
 *  - Calificativos de posición al final del núcleo («de pie», «sentado», «a una mano»…).
 *  - Adjetivos al final del núcleo (o tras el sustantivo si este lleva complemento),
 *    con concordancia de género y número: «Flexión inclinada», «Flexiones alternas».
 *  - Músculos y modificadores de nombre como «de X» tras el núcleo: «Extensión de tríceps».
 *  - Los sufijos de equipamiento van SIEMPRE al final: «Press de banca a una mano con mancuernas».
 */
const POS_QUALIFIERS = [
  'de pie', 'sentado', 'sentada', 'tumbado', 'tumbada', 'colgado', 'colgada',
  'boca arriba', 'boca abajo', 'de lado', 'de rodillas', 'en suspensión',
  'a una mano', 'a una pierna', 'a dos manos', 'a dos pies', 'sobre la cabeza',
  'con lastre', 'asistido', 'en cuatro apoyos', 'de caída', 'mirando al techo',
  'con agarre abierto', 'con agarre cerrado', 'con agarre invertido',
  'con agarre mixto', 'con agarre neutro', 'desde bloques', 'con déficit',
  'split', 'reclinada', 'estática', 'de reloj', 'a mano libre', 'con rodilla flexionada',
  'bottoms-up', 'de lado a lado',
];
const ADJ_QUALIFIERS = new Set([
  'inclinado', 'declinado', 'invertido', 'alterno', 'cruzado', 'isométrico', 'pliométrico',
  'elevado', 'rígido', 'flexionado', 'completo', 'completa', 'pesado', 'rápido', 'recto',
  'dinámico', 'medio', 'media', 'vertical', 'lateral', 'frontal', 'posterior', 'diagonal',
  'supino', 'prono', 'múltiple', 'intermedio', 'avanzado', 'abierto', 'cerrado', 'natural',
  'alto', 'bajo',
]);
// Modificadores de nombre con «de»: músculos y utensilios que en inglés van delante.
const NOUN_MODS = new Set([
  'bíceps', 'tríceps', 'hombros', 'hombro', 'pecho', 'dorsal', 'dorsales', 'cuádriceps',
  'isquios', 'glúteos', 'glúteo', 'gemelos', 'gemelo', 'cuello', 'espalda', 'antebrazo',
  'antebrazos', 'muñeca', 'muñecas', 'codo', 'codos', 'rodilla', 'rodillas', 'pierna',
  'piernas', 'abdomen', 'abdominal', 'abdominales', 'deltoide', 'deltoides', 'trapecio',
  'trapecios', 'lumbar', 'ingle', 'cadera', 'oblicuos', 'oblicuo', 'brazo', 'brazos',
  'aductor', 'aductores', 'abductor', 'abductores', 'core', 'torso', 'cuerpo', 'mano',
  'manos', 'dedos', 'cara', 'cabeza', 'talón', 'talones', 'pie', 'pies', 'cono', 'conos',
  'cajón', 'valla', 'vallas', 'estrella', 'cohete', 'tijeras', 'toalla', 'aleteo', 'pike',
  'banco', 'garra', 'rana', 'pino', 'cadena', 'asa', 'judo', 'arrastre', 'axle',
]);
const HEADS = new Set([
  'press', 'curl', 'curls', 'remo', 'remos', 'sentadilla', 'sentadillas', 'flexión',
  'flexiones', 'dominada', 'dominadas', 'elevación', 'elevaciones', 'extensión',
  'extensiones', 'apertura', 'aperturas', 'encogimiento', 'encogimientos', 'zancada',
  'zancadas', 'salto', 'saltos', 'jalón', 'fondo', 'fondos', 'tirón', 'crunch', 'plancha',
  'planchas', 'patada', 'patadas', 'contracción', 'contracciones', 'lanzamiento',
  'lanzamientos', 'empuje', 'arrancada', 'cargada', 'envión', 'swing', 'paseo', 'pullover',
  'rollout', 'puente', 'puentes', 'giro', 'giros', 'inclinación', 'rotación', 'rotaciones',
  'abducción', 'aducción', 'laterales', 'abdominal', 'abdominales', 'toques', 'ejercicio',
  'abrazo', 'pellizco', 'apretón', 'estiramiento', 'reptar', 'crawl', 'sierra',
  'limpiaparabrisas', 'molino', 'navaja', 'brinco', 'esprint', 'esprints', 'pase',
  'slam', 'serie', 'progresión', 'voltereta', 'shuffle', 'cruce', 'cruces',
]);
const PREPS = new Set(['de', 'del', 'al', 'a', 'en', 'con', 'por', 'sobre']);

function agree(adj, head) {
  // Género y número desde el núcleo real: «flexión»/-ión es femenino,
  // «flexiones» también; el plural se marca en el adjetivo.
  const base = /s$/.test(head) && !/s$/.test(adj) ? head.slice(0, -1) : head;
  // «press» acaba en -s pero es singular: el plural solo si el núcleo lo es de verdad
  const plural = /s$/.test(head) && head !== 'press' && !/s$/.test(adj);
  const fem = /a$/.test(base) || /ión$/.test(base) || /iones$/.test(head) || head === 'laterales';
  let a = adj;
  if (/o$/.test(a)) a = a.slice(0, -1) + (fem ? (plural ? 'as' : 'a') : plural ? 'os' : 'o');
  else if (/a$/.test(a) && !fem && a !== 'media' && a !== 'reclinada' && a !== 'estática') {
    a = a.slice(0, -1) + (plural ? 'os' : 'o');
  }
  return a;
}

function reorderSpanish(core) {
  const words = core.split(/\s+/).filter(Boolean);
  // Los términos que se quedan en inglés («Crunch», «Press») conservan la mayúscula
  // original: todas las comparaciones contra los sets van en minúscula.
  const lower = words.map((w) => w.toLowerCase());
  const posQ = [];
  const adjQ = [];
  const nounMods = [];
  let i = 0;
  const hasHeadAfter = (from) => lower.slice(from).some((w) => HEADS.has(w) || w === 'muerto');
  while (i < words.length) {
    const rest = lower.slice(i).join(' ');
    const posHit = POS_QUALIFIERS.find((q) => rest === q || rest.startsWith(q + ' '));
    if (posHit && hasHeadAfter(i + posHit.split(' ').length)) {
      posQ.push(posHit);
      i += posHit.split(' ').length;
      continue;
    }
    const w = lower[i];
    const remainderHasHead = hasHeadAfter(i + 1);
    if (NOUN_MODS.has(w) && remainderHasHead) { nounMods.push(w); i++; continue; }
    if (ADJ_QUALIFIERS.has(w) && remainderHasHead) { adjQ.push(w); i++; continue; }
    break;
  }
  if (i === 0) return core;
  let out = words.slice(i);
  const headIdx = out.findIndex((w, k) => HEADS.has(lower.slice(i)[k]) || lower.slice(i)[k] === 'muerto');
  const head = headIdx >= 0 ? lower.slice(i)[headIdx] : null;
  if (head) {
    // «de X» justo tras el núcleo, como tokens separados
    if (nounMods.length) {
      out = [...out.slice(0, headIdx + 1), ...nounMods.flatMap((m) => ['de', m]), ...out.slice(headIdx + 1)];
    }
    // adjetivos: tras el núcleo si lleva complemento, al final si no
    const next = out[headIdx + 1];
    const adjAgreed = adjQ.map((a) => agree(a, head));
    if (next && PREPS.has(next)) {
      out = [...out.slice(0, headIdx + 1), ...adjAgreed, ...out.slice(headIdx + 1)];
    } else {
      out = [...out, ...adjAgreed];
    }
  } else {
    out = [...out, ...nounMods, ...adjQ];
  }
  return [...out, ...posQ].join(' ');
}

/* ---------- Lógica del traductor ---------- */
// Centinelas invisibles: blindan exactamente lo que ya reemplazó una frase,
// para que el paso palabra a palabra no la re-procese.
const S_SPACE = '⁣'; // U+2063 separador invisible
const S_HYPHEN = '⁤'; // U+2064 conector invisible
// Envoltura completa: el texto blindado es un solo token para el paso palabra a palabra.
const protect = (es) => S_SPACE + es.replace(/ /g, S_SPACE).replace(/-/g, S_HYPHEN) + S_SPACE;

const PHRASES_SORTED = [...PHRASES].sort((a, b) => b[0].length - a[0].length);
const WORD_MAP = new Map();
// Convierte las frases cortas (1 palabra) en word map
for (const [en, es] of PHRASES_SORTED) {
  if (en.includes(' ') || en.includes('-')) continue;
  WORD_MAP.set(en, es);
}

function translateName(nameEn) {
  let out = nameEn;
  // 1. Extraer portadores de equipamiento → sufijos
  const suffixes = [];
  for (const [re, es] of EQUIPMENT_CARRIERS) {
    out = out.replace(re, () => {
      if (es) suffixes.push(es);
      return ' ';
    });
  }
  // La extracción deja espacios dobles que romperían las frases («Arnold  Press»):
  // normalizar antes del matching.
  out = out.replace(/\s+/g, ' ').trim();
  // 2. Frases (más largas primero) sobre el texto restante, respetando límites de palabra.
  //    OJO: escapar los caracteres especiales ANTES de convertir guion y espacio en la
  //    clase [- ], o el escape neutralizaría la clase recién insertada. La clase es
  //    bidireccional: el patrón «one legged» debe casar tanto «One Legged» como «One-Legged».
  for (const [en, es] of PHRASES_SORTED) {
    if (en.includes(' ') || en.includes('-')) {
      const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[- ]/g, '[- ]');
      const re = new RegExp(`\\b${escaped}\\b`, 'gi');
      out = out.replace(re, protect(es));
    }
  }
  // 3. Palabra a palabra el resto (con manejo simple de plurales y subtokens con guion)
  const unknown = new Set();
  out = out
    .split(/(\s+|[(),])/)
    .map((tok) => {
      if (/^\s+$/.test(tok) || /^[(),]$/.test(tok)) return tok;
      // puntuación suelta (guiones separadores) y números pasan tal cual
      if (!/[a-z]/i.test(tok) || /^[0-9]/.test(tok)) return tok;
      // blindado por una frase (centinela invisible): no tocar
      if (tok.includes(S_SPACE) || tok.includes(S_HYPHEN)) return tok;
      const translatePart = (raw) => {
        let p = raw.toLowerCase().replace(/['’]s?$/, '');
        if (!p) return raw;
        const direct = WORD_MAP.get(p);
        if (direct !== undefined) return direct;
        const singular = p.endsWith('s') && p.length > 3 ? p.slice(0, -1) : p;
        const viaSingular = WORD_MAP.get(singular);
        if (viaSingular !== undefined) return viaSingular;
        unknown.add(p);
        return raw;
      };
      // subtokens con guion y barra («Calves-SMR», «Adductor/Groin») se traducen por partes
      if (/[-/]/.test(tok)) {
        return tok
          .split(/([-/])/)
          .map((part) => (part === '-' || part === '/' ? part : translatePart(part)))
          .join('');
      }
      return translatePart(tok);
    })
    .join('');
  // restaurar los centinelas invisibles antes de reordenar
  out = out.split(S_SPACE).join(' ').split(S_HYPHEN).join('-');
  out = out.replace(/\s+/g, ' ').trim();
  // 4. Reordenación española del núcleo y sufijos de equipamiento SIEMPRE al final
  out = reorderSpanish(out);
  // limpiar preposiciones huérfanas que deja el inglés antes de añadir sufijos
  out = out.replace(/(\s+(en|de|al|a|con|y))$/, '').trim();
  out = out.replace(/\ben\s+(?=con\s)/g, '');
  // «con con» (lastre + banda): colapsar hasta estable
  let prev;
  do { prev = out; out = out.replace(/\bcon\s+con\b/gi, 'con'); } while (out !== prev);
  if (suffixes.length) out = `${out} ${suffixes.join(' ')}`;
  // 5. Limpieza: espacios dobles, separadores huérfanos, capitalizar primera letra
  out = out
    .replace(/\s+/g, ' ')
    .replace(/\s+([(),])/g, '$1')
    .replace(/([(),])\s+/g, '$1 ')
    .replace(/\(\s*\)/g, '')
    .replace(/^[ -]+/, '')
    .trim()
    .replace(/\s+,/g, ',');
  // Si el nombre quedó vacío (todo era portador de equipamiento, p. ej. «Body-Up»),
  // conservar el original inglés: mejor inglés honesto que nombre vacío.
  if (!/[a-záéíóúüñ]/i.test(out)) out = nameEn;
  out = out.charAt(0).toUpperCase() + out.slice(1);
  return { name: out, unknown: [...unknown] };
}

/* ---------- Pipeline principal ---------- */
function main() {
  const raw = JSON.parse(readFileSync(srcPath, 'utf8'));
  const exercises = [];
  const unknownWords = new Map(); // word → [names]

  for (const e of raw) {
    if (DEDUPE_BY_EN.has(e.name)) continue;
    const type =
      e.equipment === 'body only' && TYPE_BY_CATEGORY[e.category] === 'fuerza'
        ? 'calistenia'
        : TYPE_BY_CATEGORY[e.category];
    if (!type) throw new Error(`Categoría sin mapear: ${e.category}`);
    const muscle = MUSCLE_ES[e.primaryMuscles?.[0]] ?? null;
    if (!muscle) throw new Error(`Músculo sin mapear: ${e.primaryMuscles?.[0]} en ${e.name}`);
    const { name, unknown } = translateName(e.name);
    for (const w of unknown) {
      if (!unknownWords.has(w)) unknownWords.set(w, []);
      unknownWords.get(w).push(e.name);
    }
    exercises.push({
      id: uuidV5(`free-exercise-db:${e.id ?? e.name}`),
      name,
      nameEn: e.name,
      type,
      muscleGroup: muscle,
      equipment: e.equipment ? EQUIPMENT_ES[e.equipment] ?? e.equipment : null,
      origin: 'biblioteca',
    });
  }

  for (const c of CURATED) {
    exercises.push({ id: uuidV5(`rep:${c.name}`), ...c, origin: 'biblioteca' });
  }

  // Orden estable por tipo y nombre para que el seed y las capturas sean deterministas
  exercises.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, 'es'));

  const stats = exercises.reduce((acc, e) => {
    acc[e.type] = (acc[e.type] ?? 0) + 1;
    return acc;
  }, {});

  if (REPORT_ONLY || unknownWords.size > 0) {
    console.log(`== ${exercises.length} ejercicios · ${JSON.stringify(stats)}`);
    if (unknownWords.size) {
      console.log(`\n== ${unknownWords.size} palabras sin traducir:`);
      for (const [w, names] of [...unknownWords.entries()].sort((a, b) => b[1].length - a[1].length)) {
        console.log(`  ${w} (${names.length}): ${names.slice(0, 3).join(' | ')}`);
      }
    }
  }

  if (REPORT_ONLY) {
    const reviewPath = dirname(srcPath) + '/review-names.txt';
    writeFileSync(reviewPath, exercises.map((e) => `${e.type.slice(0, 4).toUpperCase()}  ${e.name}  [${e.nameEn}]`).join('\n'));
    console.log(`\nNombres para revisión: ${reviewPath}`);
    return;
  }

  if (!existsSync(dirname(outPath))) mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(exercises, null, 2));
  console.log(`Escritos ${exercises.length} ejercicios en ${outPath}`);
  console.log(`Sin traducir: ${unknownWords.size} palabras`);
}

main();
