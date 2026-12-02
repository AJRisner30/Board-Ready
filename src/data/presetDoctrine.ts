import { RegulationDoc, BoardFlashcard, ExamQuestion, VerbatimItem } from '../types';

export const PRESET_REGULATIONS: RegulationDoc[] = [
  {
    id: 'reg-adp-6-22',
    code: 'ADP 6-22',
    title: 'Army Leadership and the Profession',
    category: 'Leadership & Counseling',
    boardTrack: 'both',
    publishedDate: 'July 2019 (Incl. Change 1)',
    isPreset: true,
    uploadedAt: '2026-11-01',
    keyHighlights: [
      'Leadership is the activity of influencing people by providing purpose, direction, and motivation to accomplish the mission and improve the organization (Para 1-79).',
      'The Army Leadership Requirements Model (ALRM) consists of 3 Attributes (what a leader IS: Character, Presence, Intellect) and 3 Competencies (what a leader DOES: Leads, Develops, Achieves).',
      'Character consists of Army Values, Empathy, Warrior Ethos/Service Ethos, Discipline, and Humility.',
      'Three types of developmental counseling (ATP 6-22.1 / ADP 6-22): Event Counseling, Performance Counseling, and Professional Growth Counseling.',
      'Three types of leader power/influence: Compliance (short-term direction) and Commitment (long-term internalization of values and goals).',
    ],
    contentExcerpt: `ADP 6-22: ARMY LEADERSHIP AND THE PROFESSION
CHAPTER 1: THE ARMY PROFESSION AND LEADERSHIP
1-79. Leadership is the activity of influencing people by providing purpose, direction, and motivation to accomplish the mission and improve the organization.
- Purpose gives subordinates the reason to achieve a desired outcome. Leaders convey purpose through direct and indirect means.
- Direction deals with how to achieve a goal, task, or mission. Leaders provide direction by communicating the way ahead, prioritizing tasks, assigning responsibility, and ensuring subordinates understand the standard.
- Motivation is the will and initiative to do what is necessary to accomplish a mission.

THE ARMY LEADERSHIP REQUIREMENTS MODEL (ALRM)
The model aligns expectations around two core pillars:
1. ATTRIBUTES (What a Leader IS):
   - Character: Army Values (Loyalty, Duty, Respect, Selfless Service, Honor, Integrity, Personal Courage), Empathy, Warrior Ethos and Service Ethos, Discipline, and Humility.
   - Presence: Military and Professional Bearing, Fitness, Confidence, and Resilience.
   - Intellect: Mental Agility, Sound Judgment, Innovation, Interpersonal Tact, and Expertise.
2. COMPETENCIES (What a Leader DOES):
   - Leads: Leads Others, Builds Trust, Extends Influence Beyond the Chain of Command, Leads by Example, and Communicates.
   - Develops: Creates a Positive Environment/Fosters Esprit de Corps, Prepares Self, Develops Others (Counseling, Coaching, Mentoring), and Stewards the Profession.
   - Achieves: Gets Results by providing direction, guidance, and priorities to accomplish missions on time and to standard.

COUNSELING AND DEVELOPMENT (ATP 6-22.1 / ADP 6-22 Chapter 6)
Developmental counseling is a subordinate-centered communication that produces a plan outlining actions necessary for subordinates to achieve individual and organizational goals.
Three Major Categories of Developmental Counseling:
1. Event Counseling: Covers a specific event or situation (e.g., superior/substandard performance, reception and integration, crisis counseling, promotion board referral).
2. Performance Counseling: A review of a subordinate's duty performance over a specified period.
3. Professional Growth Counseling: Planning for the accomplishment of individual and professional goals (e.g., Pathway to Success, schools, reenlistment).`,
  },
  {
    id: 'reg-ar-600-20',
    code: 'AR 600-20',
    title: 'Army Command Policy (Command, EO & SHARP)',
    category: 'Command Policy, EO & SHARP',
    boardTrack: 'both',
    publishedDate: 'July 2020',
    isPreset: true,
    uploadedAt: '2026-11-01',
    keyHighlights: [
      'Chain of Command is the succession of commanders from superior to subordinate through which command is exercised; NCO Support Channel runs parallel to and reinforces it (Para 2-18).',
      'Equal Opportunity (EO) protected categories include race, color, sex (including gender identity and pregnancy), national origin, religion, and sexual orientation (Chapter 6).',
      'EO Complaint Options: Informal Complaint (not subject to timelines, resolved directly or via chain) and Formal Complaint (DA Form 7279, must be filed within 60 calendar days of incident).',
      'SHARP Reporting Options (Chapter 7): Restricted Reporting (confidential medical/advocacy care without triggering an official investigation) vs. Unrestricted Reporting (triggers official command and law enforcement CID investigation).',
      'Soldiers must intervene, act, and motivate others to stop sexual harassment and sexual assault (I. A.M. Strong).',
    ],
    contentExcerpt: `AR 600-20: ARMY COMMAND POLICY
CHAPTER 2: COMMAND POLICIES AND NCO SUPPORT CHANNEL
2-18. The NCO Support Channel is the channel of communication and supervision from the Command Sergeant Major to First Sergeants and then to other NCOs and enlisted personnel of the command. It is subordinate to and supports the Chain of Command. It does not supersede the chain of command.

CHAPTER 4: MILITARY DISCIPLINE AND CONDUCT
4-4. Ensuring Proper Conduct and Authority of Noncommissioned Officers: NCOs are essential links in the chain of command. Commanders will ensure NCOs are given authority commensurate with their responsibilities to execute day-to-day unit operations, maintain good order and discipline, and train individual Soldiers.

CHAPTER 6: ARMY HARASSMENT PREVENTION AND RESPONSE / EQUAL OPPORTUNITY (EO)
6-2. The U.S. Army provides equal opportunity and fair treatment for military personnel and family members without regard to race, color, sex (to include gender identity and pregnancy), national origin, religion, or sexual orientation.
EO Complaint System:
1. Informal Complaint: Any complaint that a Soldier or family member does not wish to file in writing on DA Form 7279. Not subject to formal timelines; best resolved at the lowest interpersonal level or with chain of command assistance.
2. Formal Complaint: Filed in writing using DA Form 7279 (Equal Opportunity and Harassment Complaint Form) and sworn to accuracy. Soldiers have 60 calendar days from the date of the alleged incident to file a formal complaint.

CHAPTER 7: SEXUAL HARASSMENT / ASSAULT RESPONSE AND PREVENTION (SHARP)
Two Reporting Options for Sexual Assault:
1. Restricted Reporting: Allows a victim to confidentially disclose the details of an assault to specifically designated individuals (SARC, SHARP VA, or Healthcare Personnel) and receive medical treatment, counseling, and advocacy WITHOUT triggering an official command or law enforcement investigation. Note: If disclosed to a Commander or NCO in the chain of command, Restricted Reporting is no longer an option and it must be reported as Unrestricted.
2. Unrestricted Reporting: For victims who desire medical treatment, counseling, SARC/VA support, AND an official law enforcement (CID) and command investigation, plus protective measures such as a Military Protective Order (MPO) or expedited transfer.`,
  },
  {
    id: 'reg-tc-3-21-5',
    code: 'TC 3-21.5',
    title: 'Drill and Ceremonies',
    category: 'Drill, Ceremonies & Board Etiquette',
    boardTrack: 'both',
    publishedDate: 'May 2021',
    isPreset: true,
    uploadedAt: '2026-11-01',
    keyHighlights: [
      'The three marching methods of instruction are Step-by-Step, By the Numbers, and Talk-Through (Chapter 2).',
      'Most drill commands have two parts: the Preparatory Command (states movement to be carried out) and the Command of Execution (tells when movement is to be carried out).',
      'Quick Time cadence is 120 steps per minute with a 30-inch step; Double Time cadence is 180 steps per minute with a 30-inch step; Half Step and Back Step are 15 inches.',
      'Four rest positions at the halt: Parade Rest, Stand at Ease, At Ease, and Rest.',
      'To revoke an improper command before execution, the leader gives the command "AS YOU WERE".',
    ],
    contentExcerpt: `TC 3-21.5: DRILL AND CEREMONIES
CHAPTER 1: INTRODUCTION
1-1. The purpose of drill is to enable a commander or noncommissioned officer to move their unit from one place to another in an orderly manner, to aid in disciplinary training by instilling habits of precision and response to the leader's orders, and to provide a means of enhancing the morale of troops, developing the spirit of cohesion, and presenting traditional, interesting, and well-executed ceremonies.

CHAPTER 2: INSTRUCTIONAL METHODS
2-4. Three methods of instruction are used to teach drill to Soldiers:
1. Step-by-Step Method
2. By-the-Numbers Method
3. Talk-Through Method

CHAPTER 3: COMMANDS AND THE COMMAND VOICE
3-1. A drill command is an oral order of a commander or leader.
Two-Part Commands:
1. Preparatory Command: States the movement to be carried out and mentally prepares the Soldier for its execution (e.g., in "Forward, MARCH", "Forward" is the preparatory command).
2. Command of Execution: Tells when the movement is to be carried out (e.g., "MARCH").
Combined Commands: In some commands, the preparatory command and the command of execution are combined, for example: FALL IN, AT EASE, and REST.
Supplementary Commands: Given by subordinate leaders to ensure proper execution across platoons or squads.
Directives: Oral orders given by a commander that direct or cause a subordinate leader to take action (e.g., "Have your units open ranks and stack arms").

CHAPTER 4: INDIVIDUAL DRILL
- Four Rest Positions at the Halt: Parade Rest, Stand at Ease, At Ease, and Rest.
- Marching Steps and Cadence:
  - 30-inch step (Quick Time): 120 steps per minute.
  - 15-inch step (Half Step / Back Step): 120 steps per minute.
  -Right/Left Step: 12 inches, 120 steps per minute.
  - 30-inch step (Double Time): 180 steps per minute.`,
  },
  {
    id: 'reg-fm-7-22',
    code: 'FM 7-22',
    title: 'Holistic Health and Fitness (H2F) & ACFT',
    category: 'Physical Readiness & H2F',
    boardTrack: 'both',
    publishedDate: 'October 2020',
    isPreset: true,
    uploadedAt: '2026-11-01',
    keyHighlights: [
      'The five domains of Holistic Health and Fitness (H2F) are Physical Readiness, Nutritional Readiness, Mental Readiness, Spiritual Readiness, and Sleep Readiness.',
      'The three phases of physical conditioning are Initial Conditioning, Toughening, and Sustaining.',
      'The eight principles of H2F training: Progression, Regularity, Overload, Variety, Recovery, Balance, Specificity, and Precision (PROVRBSP).',
      'A physical training session consists of three parts: Preparation (PRT Warm-up), Activities, and Recovery (Cool-down).',
      'Army Combat Fitness Test (ACFT) consists of 6 events executed in strict sequence within 120 minutes: MDL, SPT, HRP, SDC, PLK, and 2MR.',
    ],
    contentExcerpt: `FM 7-22: HOLISTIC HEALTH AND FITNESS (H2F)
CHAPTER 1: HOLISTIC HEALTH AND FITNESS SYSTEM
The H2F System integrates five domains of readiness to optimize Soldier performance and lethality while reducing injury rates:
1. Physical Readiness: Capacity to meet the physical demands of any combat or duty position.
2. Nutritional Readiness: Optimal intake of energy and nutrients to fuel performance and recovery.
3. Mental Readiness: Cognitive agility, emotional regulation, and resilience under combat stress.
4. Spiritual Readiness: Personal core beliefs, values, identity, and sense of purpose that sustain a Soldier through adversity.
5. Sleep Readiness: Requisite sleep duration and quality to restore brain function and tissue recovery.

PRINCIPLES OF TRAINING (PROVRBSP):
- Progression: Gradual increase in intensity, duration, and volume.
- Regularity: Consistent training multiple times per week.
- Overload: Workload must exceed normal daily demands.
- Variety: Prevents boredom and overuse injuries.
- Recovery: Rest periods between sessions for tissue adaptation.
- Balance: Proportionate development of all fitness components.
- Specificity: Training tailored to combat tasks.
- Precision: Strict adherence to biomechanical form and execution standards.

ARMY COMBAT FITNESS TEST (ACFT) EVENTS (ATP 7-22.01):
1. 3-Repetition Maximum Deadlift (MDL) — Muscular Strength
2. Standing Power Throw (SPT) — Explosive Power
3. Hand-Release Push-Up - Arm Extension (HRP) — Muscular Endurance
4. Sprint-Drag-Carry (SDC) — Anaerobic Endurance & Agility
5. Plank (PLK) — Core Endurance
6. Two-Mile Run (2MR) — Aerobic Endurance`,
  },
  {
    id: 'reg-ar-670-1',
    code: 'AR 670-1',
    title: 'Wear and Appearance of Army Uniforms and Insignia',
    category: 'Uniforms, Appearance & Customs',
    boardTrack: 'both',
    publishedDate: 'January 2021',
    isPreset: true,
    uploadedAt: '2026-11-01',
    keyHighlights: [
      'AR 670-1 establishes policy for uniform wear and personal appearance; DA PAM 670-1 provides specific implementation procedures and measurements.',
      'Pride in personal appearance and proper uniform wear is an individual Soldier responsibility and a primary duty of Noncommissioned Officers to inspect and enforce.',
      'Fingernails for male Soldiers will not extend beyond the tip of the finger; female Soldiers may wear fingernails up to 1/4 inch beyond the tip in uniform.',
      'Tattoos are prohibited on the head, face, neck (above the t-shirt collar), wrists, and hands (with an exception for one ring tattoo on each hand).',
      'The U.S. Flag insignia is worn on the right shoulder of the utility uniform (ACU) with the star field facing forward to give the effect of the flag flying in the breeze as the wearer moves forward.',
    ],
    contentExcerpt: `AR 670-1 / DA PAM 670-1: WEAR AND APPEARANCE OF ARMY UNIFORMS AND INSIGNIA
CHAPTER 1: INTRODUCTION AND RESPONSIBILITIES
1-6. Commanders and Noncommissioned Officers will inspect Soldiers periodically to ensure that uniforms fit properly, are clean and serviceable, and that Soldiers adhere strictly to grooming and appearance standards.

CHAPTER 3: APPEARANCE AND GROOMING POLICIES
3-2. Hair and Fingernail Standards:
- Hair must present a neat, professional, and conservative appearance and must not interfere with the proper wear of military headgear or protective equipment (such as ACH or protective mask).
- Male sideburns will not extend below the bottom of the opening of the ear, will be neatly trimmed, and will not be flared.
- Male fingernails will not extend beyond the tip of the finger. Female fingernails will not exceed 1/4 inch as measured from the tip of the finger.
3-3. Tattoo, Branding, and Body Mutilation Policy:
- Extremist, indecent, sexist, or racist tattoos are strictly prohibited anywhere on the body.
- Tattoos are prohibited on the head, face, neck (above the t-shirt collar line), inside the eyelids, mouth, and ears, and on the hands and wrists, EXCEPT Soldiers may have one ring tattoo on each hand, below the joint of the bottom segment (portion closest to the palm) of the finger.

WEAR OF THE U.S. FLAG INSIGNIA (DA PAM 670-1 Chapter 21):
All Soldiers will wear the full-color or subdued U.S. flag embroidered insignia on the right shoulder sleeve of the ACU coat. The flag insignia is worn so that the star field faces forward, or to the flag's own right, giving the effect of the flag flying in the breeze as the wearer moves forward into battle.`,
  },
];

export const INITIAL_FLASHCARDS: BoardFlashcard[] = [
  {
    id: 'fc-1',
    regulationId: 'reg-adp-6-22',
    regCode: 'ADP 6-22',
    citation: 'ADP 6-22 · Para 1-79',
    category: 'Leadership & Counseling',
    boardTrack: 'both',
    difficulty: 'Foundational',
    question: 'How does Army doctrine define Leadership?',
    spokenAnswer:
      'Sergeant Major, according to ADP 6-22, Paragraph 1-79, leadership is the activity of influencing people by providing purpose, direction, and motivation to accomplish the mission and improve the organization.',
    keyPoints: [
      'Influencing people',
      'Providing Purpose, Direction, and Motivation',
      'Accomplish the mission and improve the organization',
    ],
    mastery: 'ready',
  },
  {
    id: 'fc-2',
    regulationId: 'reg-adp-6-22',
    regCode: 'ADP 6-22',
    citation: 'ADP 6-22 · Chapter 1 (Fig 1-1)',
    category: 'Leadership & Counseling',
    boardTrack: 'both',
    difficulty: 'Foundational',
    question: 'What are the three Attributes and three Competencies of the Army Leadership Requirements Model?',
    spokenAnswer:
      'Sergeant Major, the Army Leadership Requirements Model defines what a leader IS through three Attributes—Character, Presence, and Intellect—and what a leader DOES through three Competencies—Leads, Develops, and Achieves.',
    keyPoints: [
      'Attributes (BE/KNOW): Character, Presence, Intellect',
      'Competencies (DO): Leads, Develops, Achieves',
    ],
    mastery: 'familiar',
  },
  {
    id: 'fc-3',
    regulationId: 'reg-adp-6-22',
    regCode: 'ADP 6-22',
    citation: 'ATP 6-22.1 / ADP 6-22 · Ch 6',
    category: 'Leadership & Counseling',
    boardTrack: 'promotion',
    difficulty: 'NCO Level',
    question: 'What are the three major categories of developmental counseling?',
    spokenAnswer:
      'First Sergeant, the three major categories of developmental counseling are Event Counseling, Performance Counseling, and Professional Growth Counseling.',
    keyPoints: [
      'Event Counseling (specific situation, reception, superior/substandard event)',
      'Performance Counseling (review of duty performance over a set period)',
      'Professional Growth Counseling (planning future individual and career goals)',
    ],
    mastery: 'review',
  },
  {
    id: 'fc-4',
    regulationId: 'reg-ar-600-20',
    regCode: 'AR 600-20',
    citation: 'AR 600-20 · Para 2-18',
    category: 'Command Policy, EO & SHARP',
    boardTrack: 'both',
    difficulty: 'Foundational',
    question: 'What is the NCO Support Channel and what is its relationship to the Chain of Command?',
    spokenAnswer:
      'Sergeant Major, according to AR 600-20, Paragraph 2-18, the NCO Support Channel is the channel of communication and supervision from the Command Sergeant Major to First Sergeants and other NCOs. It runs parallel to, supports, and is subordinate to the Chain of Command.',
    keyPoints: [
      'Runs from CSM to 1SGs to other NCOs and enlisted personnel',
      'Parallel and subordinate to the Chain of Command',
      'Executes established policies and standards',
    ],
    mastery: 'ready',
  },
  {
    id: 'fc-5',
    regulationId: 'reg-ar-600-20',
    regCode: 'AR 600-20',
    citation: 'AR 600-20 · Chapter 6',
    category: 'Command Policy, EO & SHARP',
    boardTrack: 'promotion',
    difficulty: 'NCO Level',
    question: 'What form is used to file a Formal Equal Opportunity (EO) complaint, and what is the filing timeline?',
    spokenAnswer:
      'First Sergeant, a Formal EO complaint is filed in writing using DA Form 7279, and the complainant has 60 calendar days from the date of the alleged incident to file.',
    keyPoints: [
      'DA Form 7279 (Equal Opportunity and Harassment Complaint Form)',
      '60 calendar days from the date of the incident',
      'Must be sworn to accuracy by the complainant',
    ],
    mastery: 'review',
  },
  {
    id: 'fc-6',
    regulationId: 'reg-ar-600-20',
    regCode: 'AR 600-20',
    citation: 'AR 600-20 · Chapter 7',
    category: 'Command Policy, EO & SHARP',
    boardTrack: 'both',
    difficulty: 'NCO Level',
    question: 'Explain the difference between Restricted and Unrestricted Reporting in the SHARP program, and what happens if a Soldier reports an assault directly to their NCO.',
    spokenAnswer:
      'Sergeant Major, Restricted Reporting allows a sexual assault victim to confidentially receive medical care, counseling, and SARC/Victim Advocate support without triggering an investigation. Unrestricted Reporting triggers an official command and CID investigation. If a victim discloses an assault directly to an NCO or Commander in the chain of command, Restricted Reporting is no longer an option and the NCO must immediately report it through the SARC and command channels.',
    keyPoints: [
      'Restricted: Confidential via SARC, VA, or Healthcare Personnel (no investigation)',
      'Unrestricted: Official CID and command investigation + protective orders',
      'Chain of Command / NCO disclosure mandates Unrestricted handling',
    ],
    mastery: 'unseen',
  },
  {
    id: 'fc-7',
    regulationId: 'reg-tc-3-21-5',
    regCode: 'TC 3-21.5',
    citation: 'TC 3-21.5 · Para 3-1',
    category: 'Drill, Ceremonies & Board Etiquette',
    boardTrack: 'som',
    difficulty: 'Foundational',
    question: 'What are the two parts of most drill commands, and what does each part do?',
    spokenAnswer:
      'First Sergeant, per TC 3-21.5, most drill commands consist of the Preparatory Command, which states the movement to be carried out and mentally prepares the Soldier, and the Command of Execution, which tells when the movement is to be carried out.',
    keyPoints: [
      'Preparatory Command: States movement & mentally prepares Soldier',
      'Command of Execution: Tells WHEN movement is carried out',
      'Combined commands example: FALL IN, AT EASE, REST',
    ],
    mastery: 'familiar',
  },
  {
    id: 'fc-8',
    regulationId: 'reg-tc-3-21-5',
    regCode: 'TC 3-21.5',
    citation: 'TC 3-21.5 · Chapter 4',
    category: 'Drill, Ceremonies & Board Etiquette',
    boardTrack: 'both',
    difficulty: 'Foundational',
    question: 'What is the length of step and cadence for Quick Time and Double Time marching?',
    spokenAnswer:
      'Sergeant Major, Quick Time is a 30-inch step marched at a cadence of 120 steps per minute. Double Time is a 30-inch step marched at a cadence of 180 steps per minute.',
    keyPoints: [
      'Quick Time: 30-inch step at 120 steps per minute',
      'Double Time: 30-inch step at 180 steps per minute',
      'Half Step / Back Step: 15-inch step at 120 steps per minute',
    ],
    mastery: 'ready',
  },
  {
    id: 'fc-9',
    regulationId: 'reg-fm-7-22',
    regCode: 'FM 7-22',
    citation: 'FM 7-22 · Chapter 1',
    category: 'Physical Readiness & H2F',
    boardTrack: 'both',
    difficulty: 'Foundational',
    question: 'What are the five domains of Holistic Health and Fitness (H2F) in FM 7-22?',
    spokenAnswer:
      'Sergeant Major, the five domains of Holistic Health and Fitness are Physical Readiness, Nutritional Readiness, Mental Readiness, Spiritual Readiness, and Sleep Readiness.',
    keyPoints: [
      'Physical Readiness',
      'Nutritional Readiness',
      'Mental Readiness',
      'Spiritual Readiness',
      'Sleep Readiness',
    ],
    mastery: 'familiar',
  },
  {
    id: 'fc-10',
    regulationId: 'reg-ar-670-1',
    regCode: 'AR 670-1',
    citation: 'DA PAM 670-1 · Para 21-18',
    category: 'Uniforms, Appearance & Customs',
    boardTrack: 'som',
    difficulty: 'Foundational',
    question: 'Why is the U.S. Flag insignia worn on the right shoulder of the ACU with the star field facing to the right?',
    spokenAnswer:
      'First Sergeant, according to DA PAM 670-1, the U.S. Flag insignia is worn with the star field facing forward to give the effect of the flag flying in the breeze as the wearer moves forward into battle.',
    keyPoints: [
      'Star field faces forward (to the flag’s own right)',
      'Simulates the flag flying in the breeze as the Soldier advances',
    ],
    mastery: 'ready',
  },
];

export const INITIAL_EXAM_QUESTIONS: ExamQuestion[] = [
  {
    id: 'eq-1',
    regulationId: 'reg-adp-6-22',
    regCode: 'ADP 6-22',
    citation: 'ADP 6-22 · Chapter 1',
    category: 'Leadership & Counseling',
    boardTrack: 'both',
    type: 'mcq',
    question:
      'Under the Army Leadership Requirements Model (ALRM), which of the following is classified as a leader COMPETENCY (what a leader DOES) rather than an ATTRIBUTE?',
    options: [
      'Character (Army Values, Empathy, Warrior Ethos, Discipline, Humility)',
      'Presence (Military Bearing, Fitness, Confidence, Resilience)',
      'Develops (Creates a Positive Environment, Prepares Self, Develops Others, Stewards the Profession)',
      'Intellect (Mental Agility, Sound Judgment, Innovation, Interpersonal Tact, Expertise)',
    ],
    correctIndex: 2,
    modelAnswer: 'Develops (Creates a Positive Environment, Prepares Self, Develops Others, Stewards the Profession)',
    explanation:
      'Per ADP 6-22, the three Attributes are Character, Presence, and Intellect. The three Competencies are Leads, Develops, and Achieves.',
  },
  {
    id: 'eq-2',
    regulationId: 'reg-ar-600-20',
    regCode: 'AR 600-20',
    citation: 'AR 600-20 · Chapter 6',
    category: 'Command Policy, EO & SHARP',
    boardTrack: 'promotion',
    type: 'mcq',
    question:
      'Within how many calendar days from the date of an alleged incident must a Soldier file a Formal Equal Opportunity (EO) complaint using DA Form 7279?',
    options: ['14 calendar days', '30 calendar days', '60 calendar days', '90 calendar days'],
    correctIndex: 2,
    modelAnswer: '60 calendar days',
    explanation:
      'Per AR 600-20 Chapter 6, Soldiers have 60 calendar days from the date of the alleged incident to file a formal EO complaint on DA Form 7279.',
  },
  {
    id: 'eq-3',
    regulationId: 'reg-tc-3-21-5',
    regCode: 'TC 3-21.5',
    citation: 'TC 3-21.5 · Chapter 3 & 4',
    category: 'Drill, Ceremonies & Board Etiquette',
    boardTrack: 'som',
    type: 'mcq',
    question:
      'Which of the following drill commands is an example of a combined command where the preparatory command and command of execution are combined?',
    options: ['Forward, MARCH', 'Parade, REST', 'FALL IN', 'Present, ARMS'],
    correctIndex: 2,
    modelAnswer: 'FALL IN',
    explanation:
      'Per TC 3-21.5 Paragraph 3-1, FALL IN, AT EASE, and REST are combined commands given without rise or inflection pause between preparatory and execution parts.',
  },
  {
    id: 'eq-4',
    regulationId: 'reg-fm-7-22',
    regCode: 'FM 7-22',
    citation: 'FM 7-22 · Chapter 1',
    category: 'Physical Readiness & H2F',
    boardTrack: 'both',
    type: 'mcq',
    question:
      'Which acronym represents the eight principles of training in FM 7-22 (Holistic Health and Fitness)?',
    options: [
      'METT-TC (Mission, Enemy, Terrain, Troops, Time, Civil)',
      'PROVRBSP (Progression, Regularity, Overload, Variety, Recovery, Balance, Specificity, Precision)',
      'OAKOC (Observation, Avenues of Approach, Key Terrain, Obstacles, Cover/Concealment)',
      'LDRSHIP (Loyalty, Duty, Respect, Selfless Service, Honor, Integrity, Personal Courage)',
    ],
    correctIndex: 1,
    modelAnswer: 'PROVRBSP (Progression, Regularity, Overload, Variety, Recovery, Balance, Specificity, Precision)',
    explanation:
      'FM 7-22 updated the traditional PROVRBS physical training principles by adding Precision (PROVRBSP) to emphasize strict biomechanical execution.',
  },
  {
    id: 'eq-5',
    regulationId: 'reg-ar-670-1',
    regCode: 'AR 670-1',
    citation: 'AR 670-1 · Para 3-3',
    category: 'Uniforms, Appearance & Customs',
    boardTrack: 'both',
    type: 'mcq',
    question:
      'According to AR 670-1 tattoo policy, what exception is permitted regarding tattoos on a Soldier’s hands?',
    options: [
      'No tattoos are allowed anywhere below the wrist bone under any circumstances',
      'One ring tattoo on each hand, below the joint of the bottom segment of the finger',
      'Up to two tattoos per hand as long as each is smaller than 1 inch',
      'Tattoos on the back of the hand are authorized if approved by the Battalion Commander',
    ],
    correctIndex: 1,
    modelAnswer: 'One ring tattoo on each hand, below the joint of the bottom segment of the finger',
    explanation:
      'AR 670-1 Paragraph 3-3 prohibits hand and wrist tattoos except for one ring tattoo on each hand, below the joint of the bottom segment of the finger.',
  },
  {
    id: 'eq-6',
    regulationId: 'reg-ar-600-20',
    regCode: 'AR 600-20',
    citation: 'AR 600-20 · Chapter 7 & ADP 6-22',
    category: 'Command Policy, EO & SHARP',
    boardTrack: 'promotion',
    type: 'scenario',
    question:
      'SCENARIO: You are a newly promoted Squad Leader. One of your Privates First Class approaches you after motor pool closeout and says, "Sergeant, I need to tell you something in strict confidence—something happened to me last weekend at the barracks and I think it was sexual assault, but I want to keep it Restricted so nobody finds out." How do you respond immediately and what actions do you take?',
    options: [],
    correctIndex: 0,
    modelAnswer:
      'Sergeant Major, before the Soldier gives detailed specifics, I would immediately and empathetically advise them that as an NCO in their chain of command, I am a mandatory reporter and cannot take a Restricted Report—if they want a Restricted Report, I will walk them directly to the Battalion/Brigade SARC, SHARP Victim Advocate, or healthcare provider right now without asking for details. If they still disclose the assault to me, I must ensure their immediate safety and medical care, protect their privacy on a strict need-to-know basis, and immediately notify the Commander and SARC to initiate an Unrestricted Report.',
    explanation:
      'Under AR 600-20 Chapter 7, only a SARC, SHARP Victim Advocate, or Healthcare Personnel can accept a Restricted Report. NCOs should preemptively inform Soldiers of this so the Soldier preserves their right to choose Restricted Reporting.',
  },
  {
    id: 'eq-7',
    regulationId: 'reg-adp-6-22',
    regCode: 'ADP 6-22',
    citation: 'ADP 6-22 · Ch 6 & ATP 6-22.1',
    category: 'Leadership & Counseling',
    boardTrack: 'promotion',
    type: 'scenario',
    question:
      'SCENARIO: A high-performing Specialist in your team who usually arrives 15 minutes early to PT has reported late twice this week, appears fatigued, and had an uncharacteristic outburst during weapons maintenance. As their first-line NCO, walk the board through your actions.',
    options: [],
    correctIndex: 0,
    modelAnswer:
      'First Sergeant, I would pull the Soldier aside privately to assess their immediate well-being and determine the root cause rather than jumping purely to punitive action. I would conduct a formal Event Counseling on DA Form 4856 documenting the two tardiness incidents and the maintenance outburst, while actively listening for underlying personal, financial, family, or sleep/mental readiness stressors. Together we would develop a concrete Plan of Action with measurable standards, connect them with unit resources (such as MFLC, Chaplain, or Financial Readiness) if needed, and schedule a follow-up assessment date.',
    explanation:
      'ATP 6-22.1 and ADP 6-22 emphasize empathetic, subordinate-centered developmental counseling using DA Form 4856 with a clear Plan of Action, leader responsibilities, and follow-up.',
  },
];

export const VERBATIM_ITEMS: VerbatimItem[] = [
  {
    id: 'verb-nco-creed',
    title: 'Creed of the Noncommissioned Officer',
    subtitle: 'Three-Paragraph Official U.S. Army NCO Creed (No-By-I)',
    citation: 'TC 7-22.7 · The Noncommissioned Officer Guide',
    category: 'creed',
    criticalKeywords: [
      'noncommissioned',
      'backbone',
      'outstanding',
      'professionalism',
      'technically',
      'tactically',
      'welfare',
      'accomplishment',
      'responsibilities',
      'initiative',
      'integrity',
      'compromise',
      'officers',
      'earned',
    ],
    boardTips: [
      'Notice the first letters of the three paragraphs spell N - C - O ("No one...", "Competence...", "Officers...").',
      'Never hesitate on the transition between Paragraph 1 and Paragraph 2 ("Competence is my watchword. My two basic responsibilities...").',
      'Speak at attention with crisp pronunciation—do not rush or slur "technically and tactically proficient".',
    ],
    stanzas: [
      'No one is more professional than I. I am a noncommissioned officer, a leader of Soldiers. As a noncommissioned officer, I realize that I am a member of a time honored corps, which is known as "The Backbone of the Army". I am proud of the Corps of Noncommissioned Officers and will at all times conduct myself so as to bring credit upon the Corps, the military service and my country regardless of the situation in which I find myself. I will not use my grade or position to attain pleasure, profit, or personal safety.',
      'Competence is my watchword. My two basic responsibilities will always be uppermost in my mind—accomplishment of my mission and the welfare of my Soldiers. I will strive to remain technically and tactically proficient. I am aware of my role as a noncommissioned officer. I will fulfill my responsibilities inherent in that role. All Soldiers are entitled to outstanding leadership; I will provide that leadership. I know my Soldiers and I will always place their needs above my own. I will communicate consistently with my Soldiers and never leave them uninformed. I will be fair and impartial when recommending both rewards and punishment.',
      'Officers of my unit will have maximum time to accomplish their duties; they will not have to accomplish mine. I will earn their respect and confidence as well as that of my Soldiers. I will be loyal to those with whom I serve; seniors, peers, and subordinates alike. I will exercise initiative by taking appropriate action in the absence of orders. I will not compromise my integrity, nor my moral courage. I will not forget, nor will I allow my comrades to forget that we are professionals, noncommissioned officers, leaders!',
    ],
  },
  {
    id: 'verb-soldiers-creed',
    title: "The Soldier's Creed & Warrior Ethos",
    subtitle: 'Mandatory Verbatim Recitation for Promotion & Soldier of the Month Boards',
    citation: 'ADP 1 · The Army / TC 3-21.5',
    category: 'creed',
    criticalKeywords: [
      'warrior',
      'Constitution',
      'mission',
      'defeat',
      'quit',
      'fallen',
      'disciplined',
      'physically',
      'mentally',
      'equipment',
      'expert',
      'professional',
      'freedom',
    ],
    boardTips: [
      'Ensure you clearly emphasize the four lines of the Warrior Ethos embedded in the center.',
      'Common board pitfall: saying "trained and proficient in my warrior tasks and drills" properly without dropping "and drills".',
    ],
    stanzas: [
      'I am an American Soldier. I am a warrior and a member of a team. I serve the people of the United States, and live the Army Values.',
      'I will always place the mission first. I will never accept defeat. I will never quit. I will never leave a fallen comrade.',
      'I am disciplined, physically and mentally tough, trained and proficient in my warrior tasks and drills. I always maintain my arms, my equipment and myself. I am an expert and I am a professional.',
      'I stand ready to deploy, engage, and destroy, the enemies of the United States of America in close combat. I am a guardian of freedom and the American way of life. I am an American Soldier.',
    ],
  },
  {
    id: 'verb-general-orders',
    title: 'The Three General Orders',
    subtitle: 'Guard Duty Fundamentals — Mandatory Verbatim Recall',
    citation: 'TC 3-21.5 / Guard Duty Doctrine',
    category: 'orders',
    criticalKeywords: [
      'charge',
      'government',
      'property',
      'view',
      'military',
      'manner',
      'keeping',
      'alert',
      'observing',
      'sight',
      'hearing',
      'violations',
      'relieved',
    ],
    boardTips: [
      'Board members frequently ask for "Your Second General Order" or "Your Third General Order" out of sequence—practice recalling each number independently.',
      'Always preface your answer with: "Sergeant Major, my [First/Second/Third] General Order is..."',
    ],
    stanzas: [
      'General Order 1: I will guard everything within the limits of my post and quit my post only when properly relieved.',
      'General Order 2: I will obey my special orders and perform all of my duties in a military manner.',
      'General Order 3: I will report violations of my special orders, emergencies, and anything not covered in my instructions to the commander of the relief.',
    ],
  },
  {
    id: 'verb-army-song',
    title: 'The Army Song',
    subtitle: 'The Army Goes Rolling Along (Intro + Chorus)',
    citation: 'AR 220-90 / Army Customs and Courtesies',
    category: 'song',
    criticalKeywords: [
      'Valley',
      'Forge',
      'Custer',
      'ranks',
      'San',
      'Juan',
      'hill',
      'country',
      'peace',
      'Right',
      'Rolling',
      'Along',
    ],
    boardTips: [
      'All Soldiers must stand at the position of Attention whenever The Army Song is played.',
      'Boards often ask for the official title ("The Army Goes Rolling Along") and the year it was officially dedicated (Veterans Day, 11 November 1956).',
    ],
    stanzas: [
      'Verse: March along, sing our song, with the Army of the free. Count the brave, count the true, who have fought to victory. We’re the Army and proud of our name! We’re the Army and proudly proclaim:',
      'First to fight for the right, And to build the Nation’s might, And The Army Goes Rolling Along. Proud of all we have done, Fighting till the battle’s won, And the Army Goes Rolling Along.',
      'Refrain: Then it’s Hi! Hi! Hey! The Army’s on its way. Count off the cadence loud and strong; For where’er we go, You will always know That The Army Goes Rolling Along.',
    ],
  },
];
