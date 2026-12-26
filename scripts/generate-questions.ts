/**
 * Bible Quest - Question Generator
 * 
 * Generates additional questions to reach 1,000+ approved questions.
 * Run with: npx tsx scripts/generate-questions.ts
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');
const QUESTIONS_DIR = join(PROJECT_ROOT, 'data', 'questions');

// ============================================
// QUESTION TEMPLATES & DATA
// ============================================

// Old Testament - Genesis
const genesisQuestions = [
  // Creation
  { book: 'Genesis', topic: 'creation', testament: 'old' as const, questions: [
    { q: 'What did God create on the second day?', options: ['Light', 'Sky (firmament)', 'Land and plants', 'Animals'], correct: 1, ref: 'Genesis 1:6-8', diff: 'easy' as const, exp: 'Genesis 1:6-8 describes God creating the firmament (sky) to separate waters above from waters below.' },
    { q: 'What did God create on the third day?', options: ['Light', 'Sky', 'Land, seas, and plants', 'Sun and moon'], correct: 2, ref: 'Genesis 1:9-13', diff: 'easy' as const, exp: 'Genesis 1:9-13: God gathered waters to reveal dry land, created seas, and caused the earth to bring forth vegetation.' },
    { q: 'What did God create on the fifth day?', options: ['Land animals', 'Sea creatures and birds', 'Humans', 'Plants'], correct: 1, ref: 'Genesis 1:20-23', diff: 'easy' as const, exp: 'Genesis 1:20-23: God created sea creatures and birds on the fifth day.' },
    { q: 'What did God create on the sixth day?', options: ['Fish', 'Birds', 'Land animals and humans', 'Stars'], correct: 2, ref: 'Genesis 1:24-31', diff: 'easy' as const, exp: 'Genesis 1:24-31: God created land animals and then humans in His image on the sixth day.' },
    { q: 'What did God do on the seventh day?', options: ['Created angels', 'Rested', 'Created Eden', 'Spoke to Adam'], correct: 1, ref: 'Genesis 2:2-3', diff: 'easy' as const, exp: 'Genesis 2:2-3: God rested on the seventh day and blessed it, making it holy.' },
    { q: 'From what did God form the first man?', options: ['Dust of the ground', 'A rib', 'Clay', 'Water'], correct: 0, ref: 'Genesis 2:7', diff: 'easy' as const, exp: 'Genesis 2:7: "Then the Lord God formed the man of dust from the ground and breathed into his nostrils the breath of life."' },
    { q: 'Where was the Garden of Eden located?', options: ['Egypt', 'Mesopotamia (between Tigris and Euphrates)', 'Canaan', 'Sinai'], correct: 1, ref: 'Genesis 2:10-14', diff: 'medium' as const, exp: 'Genesis 2:10-14 describes a river from Eden dividing into four rivers including Tigris and Euphrates, placing it in Mesopotamia.' },
    { q: 'What was the name of the first woman?', options: ['Eve', 'Lilith', 'Sarah', 'Rebekah'], correct: 0, ref: 'Genesis 3:20', diff: 'easy' as const, exp: 'Genesis 3:20: "The man called his wife\'s name Eve, because she was the mother of all living."' },
    { q: 'What fruit did Eve eat from the forbidden tree?', options: ['Apple', 'Fig', 'The Bible doesn\'t specify', 'Pomegranate'], correct: 2, ref: 'Genesis 3:6', diff: 'medium' as const, exp: 'Genesis 3:6 says "the fruit of the tree" but never identifies it as an apple. The apple tradition came later.' },
    { q: 'Who was the first murderer in the Bible?', options: ['Cain', 'Abel', 'Seth', 'Lamech'], correct: 0, ref: 'Genesis 4:8', diff: 'easy' as const, exp: 'Genesis 4:8: Cain rose up against his brother Abel and killed him.' },
  ]},
  
  // Noah & Flood
  { book: 'Genesis', topic: 'flood', testament: 'old' as const, questions: [
    { q: 'How old was Noah when the flood began?', options: ['500', '600', '700', '800'], correct: 1, ref: 'Genesis 7:6', diff: 'medium' as const, exp: 'Genesis 7:6: "Noah was six hundred years old when the flood of waters came upon the earth."' },
    { q: 'How many of each clean animal did Noah take on the ark?', options: ['Two', 'Seven pairs', 'One pair', 'Seven'], correct: 1, ref: 'Genesis 7:2-3', diff: 'medium' as const, exp: 'Genesis 7:2-3: "Take with you seven pairs of all clean animals... and a pair of the animals that are not clean."' },
    { q: 'What bird did Noah send out first from the ark?', options: ['Dove', 'Raven', 'Sparrow', 'Eagle'], correct: 1, ref: 'Genesis 8:7', diff: 'medium' as const, exp: 'Genesis 8:7: "And he sent forth a raven, and it went to and fro until the waters were dried up from the earth."' },
    { q: 'What did the dove bring back on its second trip?', options: ['Nothing', 'An olive leaf', 'A twig', 'A fish'], correct: 1, ref: 'Genesis 8:11', diff: 'medium' as const, exp: 'Genesis 8:11: "And the dove came back to him in the evening, and behold, in her mouth was a freshly plucked olive leaf."' },
    { q: 'What was the sign of God\'s covenant with Noah?', options: ['A star', 'A rainbow', 'A cloud', 'A dove'], correct: 1, ref: 'Genesis 9:13-17', diff: 'easy' as const, exp: 'Genesis 9:13-17: God set His bow (rainbow) in the cloud as a sign of the covenant never to flood the earth again.' },
  ]},
  
  // Abraham
  { book: 'Genesis', topic: 'patriarchs', testament: 'old' as const, questions: [
    { q: 'What was Abraham\'s original name?', options: ['Abram', 'Abraham', 'Abimelech', 'Amram'], correct: 0, ref: 'Genesis 17:5', diff: 'easy' as const, exp: 'Genesis 17:5: "No longer shall your name be called Abram, but your name shall be Abraham."' },
    { q: 'Where was Abraham originally from?', options: ['Haran', 'Ur of the Chaldeans', 'Canaan', 'Egypt'], correct: 1, ref: 'Genesis 11:31', diff: 'medium' as const, exp: 'Genesis 11:31: Terah took Abram from Ur of the Chaldeans to go to Canaan.' },
    { q: 'Who was Abraham\'s nephew?', options: ['Lot', 'Isaac', 'Ishmael', 'Jacob'], correct: 0, ref: 'Genesis 12:5', diff: 'easy' as const, exp: 'Genesis 12:5: Abram took Sarai his wife and Lot his brother\'s son.' },
    { q: 'How old was Abraham when Isaac was born?', options: ['90', '100', '75', '86'], correct: 1, ref: 'Genesis 21:5', diff: 'medium' as const, exp: 'Genesis 21:5: "Abraham was a hundred years old when his son Isaac was born to him."' },
    { q: 'Who was Hagar?', options: ['Abraham\'s wife', 'Sarah\'s servant', 'Lot\'s wife', 'Pharaoh\'s daughter'], correct: 1, ref: 'Genesis 16:1', diff: 'easy' as const, exp: 'Genesis 16:1: "Now Sarai, Abram\'s wife, had borne him no children. She had a female Egyptian servant whose name was Hagar."' },
    { q: 'What was the name of Abraham and Hagar\'s son?', options: ['Isaac', 'Ishmael', 'Jacob', 'Esau'], correct: 1, ref: 'Genesis 16:15', diff: 'easy' as const, exp: 'Genesis 16:15: "And Hagar bore Abram a son, and Abram called the name of his son, whom Hagar bore, Ishmael."' },
    { q: 'On which mountain did Abraham offer Isaac?', options: ['Mount Sinai', 'Mount Moriah', 'Mount Carmel', 'Mount Zion'], correct: 1, ref: 'Genesis 22:2', diff: 'medium' as const, exp: 'Genesis 22:2: God told Abraham to go to the land of Moriah and offer Isaac on one of the mountains there.' },
    { q: 'Who did Isaac marry?', options: ['Rebekah', 'Rachel', 'Leah', 'Miriam'], correct: 0, ref: 'Genesis 24:67', diff: 'easy' as const, exp: 'Genesis 24:67: "And Isaac brought her into his mother Sarah\'s tent, and took Rebekah, and she became his wife."' },
    { q: 'How old was Isaac when he married Rebekah?', options: ['20', '30', '40', '50'], correct: 2, ref: 'Genesis 25:20', diff: 'medium' as const, exp: 'Genesis 25:20: "Isaac was forty years old when he took Rebekah... to be his wife."' },
    { q: 'What were the names of Isaac and Rebekah\'s twin sons?', options: ['Jacob and Esau', 'Cain and Abel', 'Perez and Zerah', 'Manasseh and Ephraim'], correct: 0, ref: 'Genesis 25:24-26', diff: 'easy' as const, exp: 'Genesis 25:24-26: Rebekah gave birth to twins, Esau (first) and Jacob (second).' },
  ]},
  
  // Jacob & Joseph
  { book: 'Genesis', topic: 'patriarchs', testament: 'old' as const, questions: [
    { q: 'What did Jacob buy from Esau for a bowl of stew?', options: ['His birthright', 'His blessing', 'His land', 'His bow'], correct: 0, ref: 'Genesis 25:29-34', diff: 'easy' as const, exp: 'Genesis 25:31-33: Jacob said, "Sell me your birthright now." Esau said, "I am about to die; of what use is a birthright to me?"' },
    { q: 'Who helped Jacob deceive Isaac to get the blessing?', options: ['Rebekah', 'Rachel', 'Leah', 'Deborah'], correct: 0, ref: 'Genesis 27:5-17', diff: 'medium' as const, exp: 'Genesis 27:5-17: Rebekah overheard Isaac telling Esau to hunt game for a blessing meal, and she instructed Jacob to deceive his father.' },
    { q: 'Where did Jacob flee to escape Esau\'s anger?', options: ['Egypt', 'Haran', 'Moab', 'Midian'], correct: 1, ref: 'Genesis 27:43', diff: 'medium' as const, exp: 'Genesis 27:43: Rebekah told Jacob to flee to her brother Laban in Haran.' },
    { q: 'How many years did Jacob work for Rachel?', options: ['7', '14', '21', '10'], correct: 1, ref: 'Genesis 29:18-30', diff: 'medium' as const, exp: 'Genesis 29:20,30: Jacob served 7 years for Rachel, was given Leah instead, then served another 7 years for Rachel (total 14).' },
    { q: 'What was the name of Jacob\'s firstborn son?', options: ['Joseph', 'Reuben', 'Judah', 'Benjamin'], correct: 1, ref: 'Genesis 29:32', diff: 'medium' as const, exp: 'Genesis 29:32: "Leah conceived and bore a son, and she called his name Reuben."' },
    { q: 'What did Joseph\'s brothers do to him?', options: ['Killed him', 'Sold him into slavery', 'Imprisoned him', 'Exiled him'], correct: 1, ref: 'Genesis 37:28', diff: 'easy' as const, exp: 'Genesis 37:28: "Then Midianite traders passed by. And they drew Joseph up and lifted him out of the pit, and sold him to the Ishmaelites for twenty shekels of silver."' },
    { q: 'Who falsely accused Joseph in Egypt?', options: ['Potiphar', 'Potiphar\'s wife', 'The baker', 'The cupbearer'], correct: 1, ref: 'Genesis 39:7-20', diff: 'medium' as const, exp: 'Genesis 39:7-20: Potiphar\'s wife tried to seduce Joseph, and when he refused, she falsely accused him of assault.' },
    { q: 'What position did Joseph hold in Egypt?', options: ['Priest', 'Vizier (second in command)', 'General', 'Treasurer'], correct: 1, ref: 'Genesis 41:40-44', diff: 'medium' as const, exp: 'Genesis 41:40: Pharaoh said to Joseph, "You shall be over my house, and all my people shall order themselves as you command. Only as regards the throne will I be greater than you."' },
    { q: 'How many years of plenty and famine did Joseph predict?', options: ['3 and 3', '7 and 7', '5 and 5', '10 and 10'], correct: 1, ref: 'Genesis 41:29-30', diff: 'medium' as const, exp: 'Genesis 41:29-30: "Seven years of great plenty... after them seven years of famine."' },
    { q: 'Which brother offered to stay in Benjamin\'s place?', options: ['Reuben', 'Judah', 'Levi', 'Simeon'], correct: 1, ref: 'Genesis 44:33', diff: 'hard' as const, exp: 'Genesis 44:33: "Now therefore, please let your servant remain instead of the boy as a servant to my lord." This was Judah.' },
  ]},
];

// Exodus & Moses
const exodusQuestions = [
  { book: 'Exodus', topic: 'moses', testament: 'old' as const, questions: [
    { q: 'Who were Moses\' parents?', options: ['Amram and Jochebed', 'Aaron and Miriam', 'Levi and Kohath', 'Jacob and Leah'], correct: 0, ref: 'Exodus 6:20', diff: 'medium' as const, exp: 'Exodus 6:20: "Amram took as his wife Jochebed his father\'s sister, and she bore him Aaron and Moses."' },
    { q: 'What was Moses\' sister\'s name?', options: ['Miriam', 'Rachel', 'Deborah', 'Hannah'], correct: 0, ref: 'Exodus 15:20', diff: 'easy' as const, exp: 'Exodus 15:20: "Then Miriam the prophetess, the sister of Aaron, took a tambourine in her hand."' },
    { q: 'What was Moses\' brother\'s name?', options: ['Aaron', 'Joshua', 'Caleb', 'Nadab'], correct: 0, ref: 'Exodus 4:14', diff: 'easy' as const, exp: 'Exodus 4:14: "Is there not Aaron, your brother, the Levite? I know that he can speak well."' },
    { q: 'Where did Moses flee after killing the Egyptian?', options: ['Midian', 'Canaan', 'Edom', 'Moab'], correct: 0, ref: 'Exodus 2:15', diff: 'easy' as const, exp: 'Exodus 2:15: "Moses fled from Pharaoh and stayed in the land of Midian."' },
    { q: 'Who was Moses\' wife?', options: ['Zipporah', 'Ruth', 'Rahab', 'Deborah'], correct: 0, ref: 'Exodus 2:21', diff: 'easy' as const, exp: 'Exodus 2:21: "Moses was content to dwell with the man, and he gave Moses his daughter Zipporah."' },
    { q: 'What was the burning bush not consumed by?', options: ['Fire', 'Wind', 'Water', 'Time'], correct: 0, ref: 'Exodus 3:2', diff: 'easy' as const, exp: 'Exodus 3:2: "The angel of the Lord appeared to him in a flame of fire out of the midst of a bush. He looked, and behold, the bush was burning, yet it was not consumed."' },
    { q: 'What name did God reveal to Moses at the burning bush?', options: ['Elohim', 'YHWH (I AM WHO I AM)', 'Adonai', 'El Shaddai'], correct: 1, ref: 'Exodus 3:14', diff: 'medium' as const, exp: 'Exodus 3:14: "God said to Moses, \"I AM WHO I AM.\" And he said, "Say this to the people of Israel: \'I AM has sent me to you.\'"' },
    { q: 'What sign did God give Moses to prove he was sent by God?', options: ['Staff turning into serpent', 'Water into blood', 'Both of these', 'Neither'], correct: 2, ref: 'Exodus 4:1-9', diff: 'medium' as const, exp: 'Exodus 4:1-9: God gave Moses three signs: staff to serpent, hand leprous/healed, water to blood.' },
    { q: 'Who was the Pharaoh of the Exodus?', options: ['Ramses II', 'The Bible doesn\'t name him', 'Tutankhamun', 'Thutmose III'], correct: 1, ref: 'Exodus 1-12', diff: 'hard' as const, exp: 'The Bible never names the Pharaoh of the Exodus. Ramses II is a common scholarly proposal but not biblically stated.' },
    { q: 'What was the final plague on Egypt?', options: ['Darkness', 'Locusts', 'Death of firstborn', 'Hail'], correct: 2, ref: 'Exodus 11-12', diff: 'easy' as const, exp: 'Exodus 11:5: "Every firstborn in the land of Egypt shall die." Exodus 12:29-30 describes its fulfillment.' },
  ]},
  
  { book: 'Exodus', topic: 'ten-commandments', testament: 'old' as const, questions: [
    { q: 'On which mountain did Moses receive the Ten Commandments?', options: ['Mount Sinai', 'Mount Horeb', 'Both names for the same mountain', 'Mount Zion'], correct: 2, ref: 'Exodus 19-20', diff: 'medium' as const, exp: 'Exodus uses both Sinai and Horeb for the same mountain where God gave the law.' },
    { q: 'How many commandments are about our relationship with God?', options: ['3', '4', '5', '6'], correct: 1, ref: 'Exodus 20:2-11', diff: 'medium' as const, exp: 'The first four commandments (no other gods, no idols, don\'t misuse God\'s name, remember Sabbath) concern our relationship with God.' },
    { q: 'How many commandments are about our relationship with others?', options: ['4', '5', '6', '7'], correct: 2, ref: 'Exodus 20:12-17', diff: 'medium' as const, exp: 'The last six commandments (honor parents, no murder, no adultery, no stealing, no false witness, no coveting) concern relationships with others.' },
    { q: 'Which commandment forbids making idols?', options: ['First', 'Second', 'Third', 'Fourth'], correct: 1, ref: 'Exodus 20:4-6', diff: 'easy' as const, exp: 'Exodus 20:4: "You shall not make for yourself a carved image, or any likeness of anything that is in heaven above..."' },
    { q: 'Which commandment says "Remember the Sabbath day"?', options: ['Third', 'Fourth', 'Fifth', 'Sixth'], correct: 1, ref: 'Exodus 20:8-11', diff: 'easy' as const, exp: 'Exodus 20:8: "Remember the Sabbath day, to keep it holy."' },
    { q: 'Which is the only commandment with a promise?', options: ['Honor your father and mother', 'Do not murder', 'Do not steal', 'Do not covet'], correct: 0, ref: 'Exodus 20:12; Ephesians 6:2-3', diff: 'medium' as const, exp: 'Exodus 20:12: "Honor your father and your mother, that your days may be long in the land." Paul calls this "the first commandment with a promise" (Eph 6:2).' },
  ]},
  
  { book: 'Exodus', topic: 'tabernacle', testament: 'old' as const, questions: [
    { q: 'What was the innermost room of the tabernacle called?', options: ['Holy Place', 'Most Holy Place (Holy of Holies)', 'Courtyard', 'Vestibule'], correct: 1, ref: 'Exodus 26:33-34', diff: 'medium' as const, exp: 'Exodus 26:33-34: The veil separated the Holy Place from the Most Holy Place (Holy of Holies).' },
    { q: 'What was inside the Ark of the Covenant?', options: ['Manna, Aaron\'s rod, tablets of law', 'Gold and silver', 'The Ten Commandments only', 'Moses\' staff'], correct: 0, ref: 'Hebrews 9:4', diff: 'medium' as const, exp: 'Hebrews 9:4: "The ark of the covenant... containing the golden urn holding the manna, and Aaron\'s staff that budded, and the tablets of the covenant."' },
    { q: 'Who was the first high priest of Israel?', options: ['Moses', 'Aaron', 'Eleazar', 'Phinehas'], correct: 1, ref: 'Exodus 28:1', diff: 'easy' as const, exp: 'Exodus 28:1: "Then bring near to you Aaron your brother, and his sons with him, from among the people of Israel, to serve me as priests."' },
  ]},
];

// Leviticus
const leviticusQuestions = [
  { book: 'Leviticus', topic: 'law', testament: 'old' as const, questions: [
    { q: 'What is the key verse of Leviticus?', options: ['Leviticus 1:1', 'Leviticus 11:44 ("Be holy, for I am holy")', 'Leviticus 19:18', 'Leviticus 23:1'], correct: 1, ref: 'Leviticus 11:44', diff: 'medium' as const, exp: 'Leviticus 11:44: "For I am the Lord your God. Consecrate yourselves therefore, and be holy, for I am holy."' },
    { q: 'What was the Day of Atonement called in Hebrew?', options: ['Passover', 'Yom Kippur', 'Sukkot', 'Shavuot'], correct: 1, ref: 'Leviticus 16', diff: 'medium' as const, exp: 'Leviticus 16 describes Yom Kippur (Day of Atonement), when the high priest made atonement for the sins of the people.' },
    { q: 'Which two goats were used on the Day of Atonement?', options: ['One for sacrifice, one as scapegoat', 'Both sacrificed', 'Both released', 'One for priest, one for people'], correct: 0, ref: 'Leviticus 16:7-10', diff: 'medium' as const, exp: 'Leviticus 16:7-10: One goat was sacrificed for the Lord; the other (scapegoat/Azazel) carried the sins of the people into the wilderness.' },
  ]},
];

// Numbers
const numbersQuestions = [
  { book: 'Numbers', topic: 'wilderness', testament: 'old' as const, questions: [
    { q: 'How many spies did Moses send into Canaan?', options: ['2', '10', '12', '40'], correct: 2, ref: 'Numbers 13:1-16', diff: 'easy' as const, exp: 'Numbers 13:2: "Send men to spy out the land of Canaan... one man from each tribe... twelve men."' },
    { q: 'How many spies brought a good report?', options: ['0', '2', '10', '12'], correct: 1, ref: 'Numbers 14:6-9', diff: 'easy' as const, exp: 'Numbers 14:6-9: Only Joshua and Caleb brought a good report and urged the people to trust God.' },
    { q: 'How long did Israel wander in the wilderness?', options: ['20 years', '40 years', '70 years', '10 years'], correct: 1, ref: 'Numbers 14:33-34', diff: 'easy' as const, exp: 'Numbers 14:33-34: "Your children shall be shepherds in the wilderness forty years... according to the number of days you spied out the land, forty days, a year for each day."' },
    { q: 'What did God provide for food in the wilderness?', options: ['Quail and manna', 'Bread and fish', 'Fruit and nuts', 'Meat only'], correct: 0, ref: 'Exodus 16; Numbers 11', diff: 'easy' as const, exp: 'Exodus 16: God provided manna (bread from heaven) each morning and quail in the evening.' },
    { q: 'What did Moses strike to get water in the wilderness?', options: ['A rock', 'The ground', 'A tree', 'His staff'], correct: 0, ref: 'Exodus 17:6; Numbers 20:11', diff: 'easy' as const, exp: 'Exodus 17:6: "Strike the rock, and water shall come out of it." Numbers 20:11: Moses struck the rock twice.' },
    { q: 'Why was Moses not allowed to enter the Promised Land?', options: ['He killed an Egyptian', 'He struck the rock instead of speaking to it', 'He complained', 'He made a golden calf'], correct: 1, ref: 'Numbers 20:12', diff: 'medium' as const, exp: 'Numbers 20:12: "Because you did not believe in me, to uphold me as holy in the eyes of the people of Israel, therefore you shall not bring this assembly into the land."' },
    { q: 'Who succeeded Moses as leader?', options: ['Aaron', 'Joshua', 'Caleb', 'Eleazar'], correct: 1, ref: 'Numbers 27:18-23', diff: 'easy' as const, exp: 'Numbers 27:18-23: God told Moses to commission Joshua, "a man in whom is the Spirit," as his successor.' },
    { q: 'What bronze serpent did Moses make?', options: ['An idol', 'A symbol of healing', 'A decoration', 'A weapon'], correct: 1, ref: 'Numbers 21:8-9', diff: 'medium' as const, exp: 'Numbers 21:8-9: God told Moses to make a bronze serpent on a pole; anyone bitten who looked at it would live. Jesus referenced this in John 3:14-15.' },
  ]},
];

// Deuteronomy
const deuteronomyQuestions = [
  { book: 'Deuteronomy', topic: 'law', testament: 'old' as const, questions: [
    { q: 'What does "Deuteronomy" mean?', options: ['First law', 'Second law', 'God\'s law', 'Moses\' law'], correct: 1, ref: 'Deuteronomy 1:1', diff: 'medium' as const, exp: 'Deuteronomy comes from Greek "deuteronomion" meaning "second law" - a repetition/restatement of the law for the new generation.' },
    { q: 'What is the Shema?', options: ['A prayer', 'A song', 'The declaration "Hear O Israel: The Lord our God, the Lord is one"', 'A sacrifice'], correct: 2, ref: 'Deuteronomy 6:4-5', diff: 'easy' as const, exp: 'Deuteronomy 6:4-5: "Hear, O Israel: The Lord our God, the Lord is one. You shall love the Lord your God with all your heart and with all your soul and with all your might."' },
    { q: 'Where did Moses die?', options: ['Mount Sinai', 'Mount Nebo', 'Mount Zion', 'Mount Carmel'], correct: 1, ref: 'Deuteronomy 34:1,5', diff: 'easy' as const, exp: 'Deuteronomy 34:1,5: "Moses went up from the plains of Moab to Mount Nebo... So Moses the servant of the Lord died there in the land of Moab."' },
    { q: 'How old was Moses when he died?', options: ['100', '110', '120', '130'], correct: 2, ref: 'Deuteronomy 34:7', diff: 'medium' as const, exp: 'Deuteronomy 34:7: "Moses was 120 years old when he died. His eye was undimmed, and his vigor unabated."' },
  ]},
];

// Joshua
const joshuaQuestions = [
  { book: 'Joshua', topic: 'conquest', testament: 'old' as const, questions: [
    { q: 'Who was the commander of the Lord\'s army that Joshua met?', options: ['An angel', 'Michael the archangel', 'Pre-incarnate Christ (theophany)', 'Gabriel'], correct: 2, ref: 'Joshua 5:13-15', diff: 'hard' as const, exp: 'Joshua 5:14-15: "As commander of the army of the Lord I have now come... Take off your sandals from your feet, for the place where you are standing is holy." Similar to Moses at burning bush.' },
    { q: 'What city was the first conquered in Canaan?', options: ['Ai', 'Jericho', 'Hebron', 'Bethel'], correct: 1, ref: 'Joshua 6', diff: 'easy' as const, exp: 'Joshua 6: Jericho was the first city conquered after crossing the Jordan.' },
    { q: 'Who hid the spies in Jericho?', options: ['Rahab', 'Ruth', 'Deborah', 'Jael'], correct: 0, ref: 'Joshua 2', diff: 'easy' as const, exp: 'Joshua 2: Rahab the prostitute hid the two spies and helped them escape. She is in Jesus\' genealogy (Matthew 1:5).' },
    { q: 'What happened to the walls of Jericho?', options: ['They were climbed', 'They were burned', 'They fell down flat', 'They were tunneled under'], correct: 2, ref: 'Joshua 6:20', diff: 'easy' as const, exp: 'Joshua 6:20: "The wall fell down flat, so that the people went up into the city, every man straight before him."' },
    { q: 'Why did Israel lose the first battle of Ai?', options: ['Outnumbered', 'Achan\'s sin (took devoted things)', 'Poor strategy', 'No water'], correct: 1, ref: 'Joshua 7', diff: 'medium' as const, exp: 'Joshua 7:1, 11: "Israel has sinned... They have taken some of the devoted things... That is why the people of Israel cannot stand before their enemies."' },
    { q: 'What did Joshua command the sun to do?', options: ['Rise early', 'Stand still', 'Set later', 'Shine brighter'], correct: 1, ref: 'Joshua 10:12-14', diff: 'medium' as const, exp: 'Joshua 10:12-13: "Sun, stand still at Gibeon... And the sun stood still, and the moon stopped, until the nation took vengeance on their enemies."' },
    { q: 'How was the land divided among the tribes?', options: ['By lot', 'By size of tribe', 'By Joshua\'s choice', 'By conquest order'], correct: 0, ref: 'Joshua 14:2', diff: 'medium' as const, exp: 'Joshua 14:2: "Their inheritance was by lot, just as the Lord had commanded by the hand of Moses for the nine and one-half tribes."' },
  ]},
];

// Judges
const judgesQuestions = [
  { book: 'Judges', topic: 'judges', testament: 'old' as const, questions: [
    { q: 'What was the cycle repeated in Judges?', options: ['Sin, oppression, repentance, deliverance', 'War, peace, war, peace', 'Kings, judges, kings, judges', 'Plenty, famine, plenty, famine'], correct: 0, ref: 'Judges 2:11-19', diff: 'medium' as const, exp: 'Judges 2:11-19 describes the cycle: Israel sins → God gives them to enemies → They cry out → God raises a judge → Land has rest → Judge dies → Israel sins again.' },
    { q: 'Who was the first judge of Israel?', options: ['Ehud', 'Othniel', 'Deborah', 'Gideon'], correct: 1, ref: 'Judges 3:9-11', diff: 'medium' as const, exp: 'Judges 3:9-10: "The Lord raised up a deliverer for the people of Israel, who saved them, Othniel the son of Kenaz, Caleb\'s younger brother."' },
    { q: 'Which judge was left-handed?', options: ['Ehud', 'Shamgar', 'Gideon', 'Samson'], correct: 0, ref: 'Judges 3:15', diff: 'medium' as const, exp: 'Judges 3:15: "Ehud... a left-handed man." He used this to assassinate King Eglon of Moab.' },
    { q: 'What did Gideon use to confirm God\'s call?', options: ['A dream', 'A fleece', 'Urim and Thummim', 'A prophet'], correct: 1, ref: 'Judges 6:36-40', diff: 'medium' as const, exp: 'Judges 6:36-40: Gideon asked for dew on the fleece only, then dew on ground only with fleece dry.' },
    { q: 'How many men did Gideon take to battle?', options: ['300', '3000', '30000', '32000'], correct: 0, ref: 'Judges 7:7-8', diff: 'easy' as const, exp: 'Judges 7:7: "With the 300 men who lapped I will save you and give the Midianites into your hand." God reduced from 32,000 to 300.' },
    { q: 'What was Samson\'s source of strength?', options: ['His muscles', 'His uncut hair (Nazirite vow)', 'His weapons', 'His anger'], correct: 1, ref: 'Judges 13:5; 16:17', diff: 'easy' as const, exp: 'Judges 13:5: "The boy shall be a Nazirite to God from the womb." Judges 16:17: "A razor has never come upon my head, for I have been a Nazirite to God from my mother\'s womb."' },
    { q: 'Who cut Samson\'s hair?', options: ['Delilah', 'A Philistine soldier', 'A barber', 'Delilah\'s servant'], correct: 3, ref: 'Judges 16:19', diff: 'medium' as const, exp: 'Judges 16:19: "She made him sleep on her knees. And she called a man and had him shave off the seven locks of his head."' },
    { q: 'What was Samson\'s final act?', options: ['Killed 1000 with jawbone', 'Caught foxes', 'Pushed apart temple pillars', 'Escaped from Gaza'], correct: 2, ref: 'Judges 16:28-30', diff: 'easy' as const, exp: 'Judges 16:30: "Samson said, \"Let me die with the Philistines.\" Then he bowed with all his strength, and the house fell upon the lords and upon all the people."' },
    { q: 'Which woman was a judge and prophetess?', options: ['Ruth', 'Deborah', 'Jael', 'Hannah'], correct: 1, ref: 'Judges 4:4', diff: 'easy' as const, exp: 'Judges 4:4: "Now Deborah, a prophetess, the wife of Lappidoth, was judging Israel at that time."' },
    { q: 'Who killed Sisera, commander of Canaanite army?', options: ['Barak', 'Deborah', 'Jael', 'Ehud'], correct: 2, ref: 'Judges 4:21', diff: 'medium' as const, exp: 'Judges 4:21: "Jael... took a tent peg and took a hammer in her hand... drove the peg into his temple until it went down into the ground."' },
  ]},
];

// Ruth
const ruthQuestions = [
  { book: 'Ruth', topic: 'women', testament: 'old' as const, questions: [
    { q: 'Where was Naomi\'s family from?', options: ['Bethlehem', 'Jerusalem', 'Moab', 'Nazareth'], correct: 0, ref: 'Ruth 1:1-2', diff: 'easy' as const, exp: 'Ruth 1:1-2: "In the days when the judges ruled there was a famine in the land, and a man of Bethlehem in Judah went to sojourn in Moab."' },
    { q: 'Why did Naomi and her family go to Moab?', options: ['To visit relatives', 'Famine in Bethlehem', 'War', 'Trade'], correct: 1, ref: 'Ruth 1:1', diff: 'easy' as const, exp: 'Ruth 1:1: "There was a famine in the land" of Judah.' },
    { q: 'What did Ruth say to Naomi?', options: ['"Your God will be my God"', '"Where you go I will go"', '"Your people shall be my people"', 'All of the above'], correct: 3, ref: 'Ruth 1:16-17', diff: 'easy' as const, exp: 'Ruth 1:16-17: "Where you go I will go, and where you lodge I will lodge. Your people shall be my people, and your God my God."' },
    { q: 'Who was Boaz?', options: ['Naomi\'s brother', 'A relative of Naomi\'s husband', 'Ruth\'s father', 'A Moabite king'], correct: 1, ref: 'Ruth 2:1', diff: 'easy' as const, exp: 'Ruth 2:1: "Naomi had a relative of her husband\'s, a worthy man of the clan of Elimelech, whose name was Boaz."' },
    { q: 'What is a kinsman-redeemer?', options: ['A king', 'A relative who buys back family property/marries widow', 'A priest', 'A judge'], correct: 1, ref: 'Ruth 3:9', diff: 'medium' as const, exp: 'Ruth 3:9: "I am Ruth, your servant. Spread your wings over your servant, for you are a redeemer." The kinsman-redeemer protected family line and property.' },
    { q: 'Who was the son of Ruth and Boaz?', options: ['Obed', 'Jesse', 'David', 'Solomon'], correct: 0, ref: 'Ruth 4:17', diff: 'easy' as const, exp: 'Ruth 4:17: "The women of the neighborhood gave him a name, saying, "A son has been born to Naomi." They named him Obed."' },
    { q: 'What is Ruth\'s significance in Jesus\' genealogy?', options: ['She was a Jew', 'She was a Moabite woman included in Messiah\'s line', 'She was a prophetess', 'She was David\'s mother'], correct: 1, ref: 'Matthew 1:5', diff: 'medium' as const, exp: 'Matthew 1:5: "Boaz the father of Obed by Ruth." Ruth, a Moabite, is one of four women (Tamar, Rahab, Ruth, Bathsheba) in Jesus\' genealogy.' },
  ]},
];

// 1 & 2 Samuel
const samuelQuestions = [
  { book: '1 Samuel', topic: 'samuel', testament: 'old' as const, questions: [
    { q: 'Who was Samuel\'s mother?', options: ['Hannah', 'Peninnah', 'Elizabeth', 'Rachel'], correct: 0, ref: '1 Samuel 1:20', diff: 'easy' as const, exp: '1 Samuel 1:20: "In due time Hannah conceived and bore a son, and she called his name Samuel, for she said, \"I have asked for him from the Lord."' },
    { q: 'Who was the high priest when Samuel was a boy?', options: ['Eli', 'Aaron', 'Abimelech', 'Zadok'], correct: 0, ref: '1 Samuel 1:9', diff: 'easy' as const, exp: '1 Samuel 1:9: "Eli the priest was sitting on the seat beside the doorpost of the temple of the Lord."' },
    { q: 'How did God call Samuel?', options: ['In a dream', 'Audible voice at night', 'Through Eli', 'Through a vision'], correct: 1, ref: '1 Samuel 3:4-10', diff: 'easy' as const, exp: '1 Samuel 3:4-10: The Lord called "Samuel!" three times. Eli realized it was God and told Samuel to respond, "Speak, Lord, for your servant hears."' },
    { q: 'What did the people ask Samuel for?', options: ['A prophet', 'A king', 'A judge', 'A priest'], correct: 1, ref: '1 Samuel 8:5', diff: 'easy' as const, exp: '1 Samuel 8:5: "Behold, you are old and your sons do not walk in your ways. Now appoint for us a king to judge us like all the nations."' },
    { q: 'Who was the first king of Israel?', options: ['David', 'Saul', 'Solomon', 'Samuel'], correct: 1, ref: '1 Samuel 9-10', diff: 'easy' as const, exp: '1 Samuel 10:1: "Samuel took a flask of oil and poured it on his head... The Lord has anointed you to be prince over his people Israel."' },
    { q: 'From which tribe was Saul?', options: ['Judah', 'Benjamin', 'Levi', 'Ephraim'], correct: 1, ref: '1 Samuel 9:1', diff: 'medium' as const, exp: '1 Samuel 9:1: "There was a man of Benjamin whose name was Kish... They had a son whose name was Saul."' },
  ]},
  
  { book: '1 Samuel', topic: 'david', testament: 'old' as const, questions: [
    { q: 'What was David\'s occupation before becoming king?', options: ['Shepherd', 'Soldier', 'Priest', 'Farmer'], correct: 0, ref: '1 Samuel 16:11', diff: 'easy' as const, exp: '1 Samuel 16:11: "Samuel said to Jesse, "Are all your sons here?" And he said, "There remains yet the youngest, but behold, he is keeping the sheep."' },
    { q: 'Who was David\'s best friend?', options: ['Jonathan', 'Abner', 'Joab', 'Mephibosheth'], correct: 0, ref: '1 Samuel 18:1', diff: 'easy' as const, exp: '1 Samuel 18:1: "The soul of Jonathan was knit to the soul of David, and Jonathan loved him as his own soul."' },
    { q: 'What did David use to defeat Goliath?', options: ['Sword', 'Spear', 'Sling and stone', 'Bow and arrow'], correct: 2, ref: '1 Samuel 17:40, 49', diff: 'easy' as const, exp: '1 Samuel 17:40, 49: David took his staff, chose five smooth stones, put them in his shepherd\'s pouch, and used his sling.' },
    { q: 'Where did David spare Saul\'s life the first time?', options: ['Cave at En Gedi', 'Hill of Hachilah', 'Wilderness of Ziph', 'Nob'], correct: 0, ref: '1 Samuel 24:3-7', diff: 'medium' as const, exp: '1 Samuel 24:3-7: Saul entered a cave at En Gedi to relieve himself; David cut off a corner of his robe but spared his life.' },
    { q: 'Where did David spare Saul\'s life the second time?', options: ['Cave at En Gedi', 'Hill of Hachilah', 'Wilderness of Ziph', 'Nob'], correct: 1, ref: '1 Samuel 26', diff: 'medium' as const, exp: '1 Samuel 26: David and Abishai went to Saul\'s camp at Hachilah at night; David took Saul\'s spear and water jar but spared him.' },
    { q: 'Who was Abigail?', options: ['David\'s wife', 'Nabal\'s wife who became David\'s wife', 'Saul\'s daughter', 'A prophetess'], correct: 1, ref: '1 Samuel 25', diff: 'medium' as const, exp: '1 Samuel 25: Abigail, wife of foolish Nabal, interceded for her household. After Nabal died, she became David\'s wife.' },
  ]},
  
  { book: '2 Samuel', topic: 'david', testament: 'old' as const, questions: [
    { q: 'What city did David make his capital?', options: ['Hebron', 'Jerusalem', 'Bethlehem', 'Gibeah'], correct: 1, ref: '2 Samuel 5:6-10', diff: 'easy' as const, exp: '2 Samuel 5:6-10: David captured Jerusalem (Jebus) from the Jebusites and made it his capital, the City of David.' },
    { q: 'What was David\'s great sin?', options: ['Adultery with Bathsheba and murder of Uriah', 'Numbering the people', 'Both of these', 'Building the temple'], correct: 2, ref: '2 Samuel 11; 24', diff: 'medium' as const, exp: '2 Samuel 11: David committed adultery with Bathsheba and arranged Uriah\'s death. 2 Samuel 24: David took a census against God\'s will.' },
    { q: 'Which prophet confronted David about his sin?', options: ['Nathan', 'Gad', 'Samuel', 'Ahijah'], correct: 0, ref: '2 Samuel 12:1-14', diff: 'easy' as const, exp: '2 Samuel 12:1: "The Lord sent Nathan to David. He came to him and said..." Nathan told the parable of the rich man and poor man\'s lamb.' },
    { q: 'What was David\'s response to Nathan\'s rebuke?', options: ['Anger', 'Denial', '"I have sinned against the Lord"', 'Fled'], correct: 2, ref: '2 Samuel 12:13', diff: 'easy' as const, exp: '2 Samuel 12:13: "David said to Nathan, \"I have sinned against the Lord.\" And Nathan said to David, "The Lord also has put away your sin; you shall not die."' },
    { q: 'Who was David\'s son who tried to usurp the throne?', options: ['Absalom', 'Amnon', 'Adonijah', 'Solomon'], correct: 0, ref: '2 Samuel 15-18', diff: 'easy' as const, exp: '2 Samuel 15:10: "Absalom sent secret messengers... saying, \"Absalom is king at Hebron."' },
    { q: 'Who killed Absalom?', options: ['David', 'Joab', 'Absalom\'s mule', 'A soldier'], correct: 1, ref: '2 Samuel 18:14', diff: 'medium' as const, exp: '2 Samuel 18:14: "Joab took three javelins in his hand and thrust them into the heart of Absalom while he was still alive in the oak."' },
  ]},
];

// 1 & 2 Kings
const kingsQuestions = [
  { book: '1 Kings', topic: 'solomon', testament: 'old' as const, questions: [
    { q: 'Who succeeded David as king?', options: ['Adonijah', 'Solomon', 'Absalom', 'Nathan'], correct: 1, ref: '1 Kings 1-2', diff: 'easy' as const, exp: '1 Kings 1:39-40: Zadok anointed Solomon; the people rejoiced. 1 Kings 2:12: "Solomon sat on the throne of David his father, and his kingdom was firmly established."' },
    { q: 'What did Solomon ask God for?', options: ['Long life', 'Riches', 'Wisdom', 'Victory over enemies'], correct: 2, ref: '1 Kings 3:9', diff: 'easy' as const, exp: '1 Kings 3:9: "Give your servant therefore an understanding mind to govern your people, that I may discern between good and evil."' },
    { q: 'What famous judgment demonstrated Solomon\'s wisdom?', options: ['Two women and a baby', 'Two men and a field', 'A dispute over water', 'A boundary dispute'], correct: 0, ref: '1 Kings 3:16-28', diff: 'easy' as const, exp: '1 Kings 3:16-28: Two women claimed the same living baby. Solomon said to cut the baby in half; the real mother said to give it to the other woman.' },
    { q: 'What did Solomon build?', options: ['The Temple in Jerusalem', 'A palace in Egypt', 'A wall around Israel', 'A fleet of ships'], correct: 0, ref: '1 Kings 6', diff: 'easy' as const, exp: '1 Kings 6:1: "In the four hundred and eightieth year after the people of Israel came out of Egypt... he began to build the house of the Lord."' },
    { q: 'How many wives and concubines did Solomon have?', options: ['100', '700 wives and 300 concubines', '300', '1000'], correct: 1, ref: '1 Kings 11:3', diff: 'medium' as const, exp: '1 Kings 11:3: "He had 700 wives, who were princesses, and 300 concubines. And his wives turned away his heart."' },
    { q: 'Who was the Queen of Sheba?', options: ['Solomon\'s wife', 'A visitor who tested his wisdom', 'A prophetess', 'An enemy queen'], correct: 1, ref: '1 Kings 10:1-13', diff: 'medium' as const, exp: '1 Kings 10:1: "The queen of Sheba heard of the fame of Solomon... she came to test him with hard questions."' },
  ]},
  
  { book: '1 Kings', topic: 'elijah', testament: 'old' as const, questions: [
    { q: 'Where was Elijah from?', options: ['Tishbe in Gilead', 'Jerusalem', 'Samaria', 'Bethel'], correct: 0, ref: '1 Kings 17:1', diff: 'medium' as const, exp: '1 Kings 17:1: "Elijah the Tishbite, of Tishbe in Gilead."' },
    { q: 'What did Elijah predict to Ahab?', options: ['Victory in war', 'A severe drought', 'A great flood', 'A plague'], correct: 1, ref: '1 Kings 17:1', diff: 'easy' as const, exp: '1 Kings 17:1: "As the Lord, the God of Israel, lives, before whom I stand, there shall be neither dew nor rain these years, except by my word."' },
    { q: 'How was Elijah fed during the drought?', options: ['By ravens', 'By a widow', 'By angels', 'All of the above'], correct: 3, ref: '1 Kings 17:2-16', diff: 'medium' as const, exp: '1 Kings 17:4: Ravens brought bread and meat. 1 Kings 17:9-16: A widow at Zarephath fed him from her jar of flour and jug of oil that never ran out.' },
    { q: 'What happened on Mount Carmel?', options: ['Elijah called fire from heaven', 'Elijah ascended to heaven', 'Elijah met God in a cave', 'Elijah anointed Elisha'], correct: 0, ref: '1 Kings 18', diff: 'easy' as const, exp: '1 Kings 18:38: "The fire of the Lord fell and consumed the burnt offering and the wood and the stones and the dust, and licked up the water in the trench."' },
    { q: 'How did Elijah go to heaven?', options: ['Died of old age', 'In a chariot of fire', 'Was buried by Elisha', 'Disappeared'], correct: 1, ref: '2 Kings 2:11', diff: 'easy' as const, exp: '2 Kings 2:11: "Behold, chariots of fire and horses of fire separated the two of them. And Elijah went up by a whirlwind into heaven."' },
    { q: 'Who was Elisha?', options: ['Elijah\'s servant who became his successor', 'Elijah\'s brother', 'A king of Israel', 'A priest'], correct: 0, ref: '1 Kings 19:19-21', diff: 'easy' as const, exp: '1 Kings 19:19-21: Elijah found Elisha plowing, threw his cloak on him, and Elisha followed as his attendant and successor.' },
  ]},
];

// 2 Kings
const twoKingsQuestions = [
  { book: '2 Kings', topic: 'elisha', testament: 'old' as const, questions: [
    { q: 'What did Elisha ask from Elijah?', options: ['His cloak', 'A double portion of his spirit', 'His mantle', 'All of the above'], correct: 1, ref: '2 Kings 2:9', diff: 'medium' as const, exp: '2 Kings 2:9: "Please let there be a double portion of your spirit on me." Elijah said it was a hard thing but would happen if Elisha saw him taken.' },
    { q: 'What miracle did Elisha do with a widow\'s oil?', options: ['Turned water to oil', 'Multiplied oil to pay debts', 'Healed oil', 'Found oil'], correct: 1, ref: '2 Kings 4:1-7', diff: 'medium' as const, exp: '2 Kings 4:6: "When the vessels were full, she said to her son, \"Bring me another vessel." And he said, "There is not another." Then the oil stopped flowing."' },
    { q: 'Who did Elisha raise from the dead?', options: ['A widow\'s son', 'The Shunammite woman\'s son', 'A prophet', 'Naaman'], correct: 1, ref: '2 Kings 4:18-37', diff: 'medium' as const, exp: '2 Kings 4:34-35: Elisha lay on the child, "and the child sneezed seven times, and the child opened his eyes."' },
    { q: 'Who was Naaman?', options: ['A king of Israel', 'Commander of Syrian army with leprosy', 'A prophet', 'Elisha\'s servant'], correct: 1, ref: '2 Kings 5', diff: 'easy' as const, exp: '2 Kings 5:1: "Naaman, commander of the army of the king of Syria... was a mighty man... but he was a leper."' },
    { q: 'What did Elisha tell Naaman to do?', options: ['Wash in the Jordan 7 times', 'Sacrifice a lamb', 'Pray for 40 days', 'Give money'], correct: 0, ref: '2 Kings 5:10', diff: 'easy' as const, exp: '2 Kings 5:10: "Go and wash in the Jordan seven times, and your flesh shall be restored, and you shall be clean."' },
    { q: 'What happened to the ax head that fell in the water?', options: ['Lost forever', 'Elisha made it float', 'A fish swallowed it', 'Elisha bought a new one'], correct: 1, ref: '2 Kings 6:5-7', diff: 'medium' as const, exp: '2 Kings 6:6-7: "He cut off a stick and threw it in there and made the iron float... He said, "Take it up." So he reached out his hand and took it."' },
  ]},
];

// 1 & 2 Chronicles (brief)
const chroniclesQuestions = [
  { book: '1 Chronicles', topic: 'genealogy', testament: 'old' as const, questions: [
    { q: 'What is the main focus of 1 Chronicles 1-9?', options: ['David\'s wars', 'Genealogies from Adam to David', 'Temple construction', 'Solomon\'s wisdom'], correct: 1, ref: '1 Chronicles 1-9', diff: 'medium' as const, exp: '1 Chronicles 1-9 contains extensive genealogies tracing from Adam through the tribes to the returned exiles, emphasizing the Davidic line.' },
    { q: 'Who prepared materials for the temple?', options: ['Solomon', 'David', 'Nathan', 'Zadok'], correct: 1, ref: '1 Chronicles 22', diff: 'medium' as const, exp: '1 Chronicles 22: David made extensive preparations for the temple his son Solomon would build: stone, iron, bronze, cedar logs.' },
  ]},
];

// Ezra, Nehemiah, Esther
const postExileQuestions = [
  { book: 'Ezra', topic: 'return', testament: 'old' as const, questions: [
    { q: 'Who issued the decree allowing Jews to return to Jerusalem?', options: ['Nebuchadnezzar', 'Cyrus king of Persia', 'Darius', 'Artaxerxes'], correct: 1, ref: 'Ezra 1:1-4', diff: 'easy' as const, exp: 'Ezra 1:1: "In the first year of Cyrus king of Persia... the Lord stirred up the spirit of Cyrus... to build him a house at Jerusalem."' },
    { q: 'Who led the first return from exile?', options: ['Ezra', 'Nehemiah', 'Zerubbabel', 'Haggai'], correct: 2, ref: 'Ezra 2:2', diff: 'medium' as const, exp: 'Ezra 2:2: "They came with Zerubbabel..." The first return (538 BC) was led by Zerubbabel (governor) and Jeshua (high priest).' },
    { q: 'What was rebuilt first in Jerusalem?', options: ['The wall', 'The palace', 'The altar and temple foundation', 'Houses'], correct: 2, ref: 'Ezra 3:2-6', diff: 'medium' as const, exp: 'Ezra 3:2-6: Jeshua and Zerubbabel built the altar first, then laid the temple foundation (Ezra 3:10).' },
  ]},
  
  { book: 'Nehemiah', topic: 'wall', testament: 'old' as const, questions: [
    { q: 'What was Nehemiah\'s position in the Persian court?', options: ['Cupbearer to the king', 'Governor', 'General', 'Scribe'], correct: 0, ref: 'Nehemiah 1:11', diff: 'easy' as const, exp: 'Nehemiah 1:11: "I was cupbearer to the king."' },
    { q: 'How long did it take to rebuild the wall?', options: ['52 days', '52 weeks', '52 months', '5 years'], correct: 0, ref: 'Nehemiah 6:15', diff: 'easy' as const, exp: 'Nehemiah 6:15: "The wall was finished on the twenty-fifth day of the month Elul, in fifty-two days."' },
    { q: 'Who opposed the rebuilding of the wall?', options: ['Sanballat and Tobiah', 'Ezra and Zerubbabel', 'Haggai and Zechariah', 'The priests'], correct: 0, ref: 'Nehemiah 2:19; 4:1-3', diff: 'medium' as const, exp: 'Nehemiah 2:19; 4:1-3: Sanballat the Horonite, Tobiah the Ammonite, and Geshem the Arab mocked and opposed the work.' },
  ]},
  
  { book: 'Esther', topic: 'esther', testament: 'old' as const, questions: [
    { q: 'What was Esther\'s Hebrew name?', options: ['Hadassah', 'Miriam', 'Rachel', 'Deborah'], correct: 0, ref: 'Esther 2:7', diff: 'medium' as const, exp: 'Esther 2:7: "He was bringing up Hadassah, that is Esther, the daughter of his uncle..."' },
    { q: 'Who was Esther\'s cousin and guardian?', options: ['Mordecai', 'Haman', 'Ahasuerus', 'Vashti'], correct: 0, ref: 'Esther 2:7', diff: 'easy' as const, exp: 'Esther 2:7: Mordecai took Esther as his own daughter when her parents died.' },
    { q: 'Who plotted to destroy the Jews?', options: ['Mordecai', 'Haman', 'Ahasuerus', 'Vashti'], correct: 1, ref: 'Esther 3:6', diff: 'easy' as const, exp: 'Esther 3:6: Haman sought to destroy all Jews because Mordecai wouldn\'t bow to him.' },
    { q: 'What festival commemorates the Jews\' deliverance?', options: ['Passover', 'Purim', 'Hanukkah', 'Yom Kippur'], correct: 1, ref: 'Esther 9:26-28', diff: 'easy' as const, exp: 'Esther 9:26-28: "Therefore they called these days Purim... that these days should be remembered and kept throughout every generation."' },
  ]},
];

// Job
const jobQuestions = [
  { book: 'Job', topic: 'suffering', testament: 'old' as const, questions: [
    { q: 'Where was Job from?', options: ['Uz', 'Israel', 'Edom', 'Moab'], correct: 0, ref: 'Job 1:1', diff: 'medium' as const, exp: 'Job 1:1: "There was a man in the land of Uz whose name was Job."' },
    { q: 'How did God describe Job?', options: ['Wise', 'Rich', 'Blameless and upright', 'Powerful'], correct: 2, ref: 'Job 1:8', diff: 'easy' as const, exp: 'Job 1:8: "Have you considered my servant Job, that there is none like him on the earth, a blameless and upright man, who fears God and turns away from evil?"' },
    { q: 'What did Satan claim about Job?', options: ['He only serves God for blessings', 'He is secretly wicked', 'He will curse God to His face', 'He doesn\'t know God'], correct: 0, ref: 'Job 1:9-11', diff: 'medium' as const, exp: 'Job 1:9-11: "Does Job fear God for no reason?... But stretch out your hand and touch all that he has, and he will curse you to your face."' },
    { q: 'What happened to Job\'s children?', options: ['They died in a house collapse', 'They were killed by raiders', 'They got sick', 'They left home'], correct: 0, ref: 'Job 1:18-19', diff: 'medium' as const, exp: 'Job 1:18-19: A great wind struck the house where Job\'s children were feasting, and it fell on them, killing them all.' },
    { q: 'What disease afflicted Job?', options: ['Leprosy', 'Boils', 'Blindness', 'Paralysis'], correct: 1, ref: 'Job 2:7', diff: 'easy' as const, exp: 'Job 2:7: "Satan... struck Job with loathsome sores from the sole of his foot to the crown of his head."' },
    { q: 'What was Job\'s wife\'s advice?', options: ['Pray more', '"Curse God and die"', 'Be patient', 'See a doctor'], correct: 1, ref: 'Job 2:9', diff: 'medium' as const, exp: 'Job 2:9: "His wife said to him, \"Do you still hold fast your integrity? Curse God and die."' },
    { q: 'How many friends came to comfort Job?', options: ['2', '3', '4', '5'], correct: 1, ref: 'Job 2:11', diff: 'easy' as const, exp: 'Job 2:11: "Now when Job\'s three friends heard of all this evil... Eliphaz, Bildad, and Zophar." (Elihu speaks later).' },
    { q: 'What was Job\'s famous declaration of faith?', options: ['"The Lord gave, the Lord has taken away"', '"I know that my Redeemer lives"', '"Though He slay me, yet will I trust Him"', 'All of the above'], correct: 3, ref: 'Job 1:21; 13:15; 19:25', diff: 'medium' as const, exp: 'Job 1:21: "The Lord gave, and the Lord has taken away; blessed be the name of the Lord." Job 13:15: "Though he slay me, I will hope in him." Job 19:25: "I know that my Redeemer lives."' },
    { q: 'How did God answer Job?', options: ['Explained why he suffered', 'Asked Job questions about creation', 'Punished his friends', 'Restored his wealth immediately'], correct: 1, ref: 'Job 38-41', diff: 'hard' as const, exp: 'Job 38-41: God answered from the whirlwind with questions about creation, not explanations. Job repented in dust and ashes (Job 42:6).' },
    { q: 'How did Job\'s story end?', options: ['He died in poverty', 'God restored his fortunes double', 'He never recovered', 'His friends were punished'], correct: 1, ref: 'Job 42:10-17', diff: 'easy' as const, exp: 'Job 42:10: "The Lord restored the fortunes of Job... and the Lord gave Job twice as much as he had before."' },
  ]},
];

// Psalms
const psalmsQuestions = [
  { book: 'Psalms', topic: 'psalms', testament: 'old' as const, questions: [
    { q: 'Who wrote the most psalms?', options: ['David', 'Moses', 'Asaph', 'Solomon'], correct: 0, ref: 'Psalm titles', diff: 'easy' as const, exp: 'David is attributed with 73 psalms in the titles (though some debate exact number).' },
    { q: 'Which psalm is the longest?', options: ['Psalm 23', 'Psalm 51', 'Psalm 119', 'Psalm 150'], correct: 2, ref: 'Psalm 119', diff: 'easy' as const, exp: 'Psalm 119 has 176 verses, an acrostic poem using all 22 Hebrew letters.' },
    { q: 'Which psalm is the shortest?', options: ['Psalm 1', 'Psalm 117', 'Psalm 23', 'Psalm 150'], correct: 1, ref: 'Psalm 117', diff: 'medium' as const, exp: 'Psalm 117 has only 2 verses, the shortest chapter in the Bible.' },
    { q: 'What is Psalm 51 about?', options: ['Creation', 'David\'s repentance after Bathsheba', 'The Messiah', 'Praise'], correct: 1, ref: 'Psalm 51', diff: 'easy' as const, exp: 'Psalm 51 superscription: "A Psalm of David, when Nathan the prophet went to him, after he had gone in to Bathsheba."' },
    { q: 'Which psalm begins "The Lord is my shepherd"?', options: ['Psalm 1', 'Psalm 23', 'Psalm 51', 'Psalm 119'], correct: 1, ref: 'Psalm 23:1', diff: 'easy' as const, exp: 'Psalm 23:1: "The Lord is my shepherd; I shall not want."' },
    { q: 'Which psalm is a Messianic prophecy quoted in the New Testament?', options: ['Psalm 2', 'Psalm 22', 'Psalm 110', 'All of the above'], correct: 3, ref: 'Psalms 2, 22, 110', diff: 'hard' as const, exp: 'Psalm 2:7 (Heb 1:5; 5:5); Psalm 22 (crucifixion details); Psalm 110:1 (most quoted OT verse in NT - Matt 22:44; Heb 1:13).' },
    { q: 'What type of psalm is Psalm 150?', options: ['Lament', 'Thanksgiving', 'Praise/Hallelujah', 'Wisdom'], correct: 2, ref: 'Psalm 150', diff: 'easy' as const, exp: 'Psalm 150 is the final psalm, a pure call to praise: "Praise the Lord! Praise God in his sanctuary..."' },
  ]},
];

// Proverbs
const proverbsQuestions = [
  { book: 'Proverbs', topic: 'wisdom', testament: 'old' as const, questions: [
    { q: 'Who wrote most of Proverbs?', options: ['David', 'Solomon', 'Hezekiah', 'Agur'], correct: 1, ref: 'Proverbs 1:1', diff: 'easy' as const, exp: 'Proverbs 1:1: "The proverbs of Solomon, son of David, king of Israel." Also 10:1; 25:1 (Hezekiah\'s men copied).' },
    { q: 'What is the beginning of wisdom?', options: ['Knowledge', 'Fear of the Lord', 'Education', 'Experience'], correct: 1, ref: 'Proverbs 1:7; 9:10', diff: 'easy' as const, exp: 'Proverbs 1:7: "The fear of the Lord is the beginning of knowledge; fools despise wisdom and instruction."' },
    { q: 'Complete: "A soft answer turns away ______"', options: ['anger', 'wrath', 'strife', 'all of the above'], correct: 1, ref: 'Proverbs 15:1', diff: 'easy' as const, exp: 'Proverbs 15:1: "A soft answer turns away wrath, but a harsh word stirs up anger."' },
    { q: 'Complete: "Pride goes before ______"', options: ['a fall', 'destruction', 'shame', 'honor'], correct: 1, ref: 'Proverbs 16:18', diff: 'easy' as const, exp: 'Proverbs 16:18: "Pride goes before destruction, and a haughty spirit before a fall."' },
    { q: 'Who is described in Proverbs 31?', options: ['A wise king', 'A virtuous woman', 'A fool', 'A lazy man'], correct: 1, ref: 'Proverbs 31:10-31', diff: 'easy' as const, exp: 'Proverbs 31:10: "An excellent wife who can find? She is far more precious than jewels."' },
    { q: 'What does "iron sharpens iron" refer to?', options: ['Blacksmithing', 'Friendship sharpening character', 'Warfare', 'Tools'], correct: 1, ref: 'Proverbs 27:17', diff: 'medium' as const, exp: 'Proverbs 27:17: "Iron sharpens iron, and one man sharpens another." Mutual edification among friends.' },
  ]},
];

// Ecclesiastes
const ecclesiastesQuestions = [
  { book: 'Ecclesiastes', topic: 'wisdom', testament: 'old' as const, questions: [
    { q: 'Who is the "Preacher" (Qoheleth)?', options: ['David', 'Solomon', 'Hezekiah', 'Unknown'], correct: 1, ref: 'Ecclesiastes 1:1', diff: 'medium' as const, exp: 'Ecclesiastes 1:1: "The words of the Preacher, the son of David, king in Jerusalem." Traditionally Solomon.' },
    { q: 'What is the key word/theme of Ecclesiastes?', options: ['Wisdom', 'Vanity (hevel)', 'Joy', 'Law'], correct: 1, ref: 'Ecclesiastes 1:2', diff: 'easy' as const, exp: 'Ecclesiastes 1:2: "Vanity of vanities, says the Preacher, vanity of vanities! All is vanity." (hevel = vapor/breath/futility).' },
    { q: 'Complete: "There is a time for everything, and a season for ______"', options: ['every activity under heaven', 'every purpose', 'every man', 'every work'], correct: 0, ref: 'Ecclesiastes 3:1', diff: 'easy' as const, exp: 'Ecclesiastes 3:1: "For everything there is a season, and a time for every matter under heaven."' },
    { q: 'What is the conclusion of Ecclesiastes?', options: ['Eat, drink, be merry', 'Fear God and keep his commandments', 'All is meaningless', 'Wisdom is better than folly'], correct: 1, ref: 'Ecclesiastes 12:13-14', diff: 'medium' as const, exp: 'Ecclesiastes 12:13-14: "The end of the matter; all has been heard. Fear God and keep his commandments, for this is the whole duty of man."' },
  ]},
];

// Song of Solomon
const songQuestions = [
  { book: 'Song of Solomon', topic: 'love', testament: 'old' as const, questions: [
    { q: 'Who wrote Song of Solomon?', options: ['David', 'Solomon', 'Hezekiah', 'Unknown'], correct: 1, ref: 'Song of Solomon 1:1', diff: 'easy' as const, exp: 'Song of Solomon 1:1: "The Song of Songs, which is Solomon\'s."' },
    { q: 'What is the main theme?', options: ['God\'s love for Israel', 'Marital love', 'Christ and the Church', 'All are valid interpretations'], correct: 3, ref: 'Song of Solomon', diff: 'medium' as const, exp: 'Historically: marital love. Jewish interpretation: God and Israel. Christian interpretation: Christ and Church. All three are valid hermeneutical approaches.' },
  ]},
];

// Major Prophets
const isaiahQuestions = [
  { book: 'Isaiah', topic: 'prophecy', testament: 'old' as const, questions: [
    { q: 'What does "Isaiah" mean?', options: ['God is salvation', 'God is my judge', 'Who is like God', 'Servant of the Lord'], correct: 0, ref: 'Isaiah 1:1', diff: 'medium' as const, exp: 'Isaiah (Yeshayahu) means "Yahweh is salvation" or "The Lord saves."' },
    { q: 'In what year did Isaiah\'s vision begin?', options: ['740 BC', 'The year King Uzziah died', '701 BC', '586 BC'], correct: 1, ref: 'Isaiah 6:1', diff: 'hard' as const, exp: 'Isaiah 6:1: "In the year that King Uzziah died I saw the Lord sitting upon a throne, high and lifted up." (~740 BC).' },
    { q: 'What did the seraphim cry?', options: ['Holy, holy, holy', 'Worthy is the Lamb', 'Glory to God', 'Peace on earth'], correct: 0, ref: 'Isaiah 6:3', diff: 'easy' as const, exp: 'Isaiah 6:3: "Holy, holy, holy is the Lord of hosts; the whole earth is full of his glory!"' },
    { q: 'What was Isaiah\'s response to the vision?', options: ['Joy', '"Woe is me! For I am lost"', 'Fear', 'Praise'], correct: 1, ref: 'Isaiah 6:5', diff: 'easy' as const, exp: 'Isaiah 6:5: "Woe is me! For I am lost; for I am a man of unclean lips, and I dwell in the midst of a people of unclean lips."' },
    { q: 'How was Isaiah\'s guilt taken away?', options: ['He confessed', 'A seraph touched his lips with a coal', 'He offered a sacrifice', 'The angel forgave him'], correct: 1, ref: 'Isaiah 6:6-7', diff: 'medium' as const, exp: 'Isaiah 6:6-7: A seraph took a burning coal from the altar with tongs, touched Isaiah\'s mouth, and said "your guilt is taken away, and your sin atoned for."' },
    { q: 'What is the sign of Immanuel?', options: ['A star', 'A virgin shall conceive', 'A child eating curds and honey', 'Both B and C'], correct: 3, ref: 'Isaiah 7:14-15', diff: 'medium' as const, exp: 'Isaiah 7:14: "Behold, the virgin shall conceive and bear a son, and shall call his name Immanuel." Verse 15 adds "He shall eat curds and honey when he knows how to refuse the evil."' },
    { q: 'What are the four titles of the child in Isaiah 9:6?', options: ['King, Priest, Prophet, Judge', 'Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace', 'Savior, Redeemer, Lord, King', 'Light, Truth, Way, Life'], correct: 1, ref: 'Isaiah 9:6', diff: 'medium' as const, exp: 'Isaiah 9:6: "For to us a child is born... and his name shall be called Wonderful Counselor, Mighty God, Everlasting Father, Prince of Peace."' },
    { q: 'Which chapter contains the Suffering Servant song?', options: ['Isaiah 40', 'Isaiah 53', 'Isaiah 55', 'Isaiah 61'], correct: 1, ref: 'Isaiah 52:13-53:12', diff: 'medium' as const, exp: 'Isaiah 52:13-53:12 is the fourth Servant Song, describing the suffering servant who bears our griefs and is wounded for our transgressions.' },
    { q: 'What does Isaiah 53:5 say?', options: ['He was pierced for our transgressions', 'He was crushed for our iniquities', 'By his wounds we are healed', 'All of the above'], correct: 3, ref: 'Isaiah 53:5', diff: 'medium' as const, exp: 'Isaiah 53:5: "But he was pierced for our transgressions; he was crushed for our iniquities; upon him was the chastisement that brought us peace, and with his wounds we are healed."' },
    { q: 'What does Isaiah 40:31 promise?', options: ['Strength for the weary', 'Eagle\'s wings for those who wait on the Lord', 'They shall run and not be weary', 'All of the above'], correct: 3, ref: 'Isaiah 40:31', diff: 'easy' as const, exp: 'Isaiah 40:31: "But they who wait for the Lord shall renew their strength; they shall mount up with wings like eagles; they shall run and not be weary; they shall walk and not faint."' },
  ]},
];

const jeremiahQuestions = [
  { book: 'Jeremiah', topic: 'prophecy', testament: 'old' as const, questions: [
    { q: 'What was Jeremiah\'s nickname?', options: ['The weeping prophet', 'The fiery prophet', 'The royal prophet', 'The silent prophet'], correct: 0, ref: 'Jeremiah 9:1', diff: 'easy' as const, exp: 'Jeremiah 9:1: "Oh that my head were waters, and my eyes a fountain of tears, that I might weep day and night for the slain of the daughter of my people!"' },
    { q: 'When was Jeremiah called?', options: ['As a child', 'In his youth', 'As an old man', 'As a priest'], correct: 1, ref: 'Jeremiah 1:6-7', diff: 'medium' as const, exp: 'Jeremiah 1:6-7: "Ah, Lord God! Behold, I do not know how to speak, for I am only a youth." God said not to say "I am only a youth."' },
    { q: 'What did Jeremiah see in his first vision?', options: ['An almond branch', 'A boiling pot', 'Both', 'A scroll'], correct: 2, ref: 'Jeremiah 1:11-13', diff: 'medium' as const, exp: 'Jeremiah 1:11-13: 1) Almond branch (shaqed) - "I am watching (shoqed) over my word." 2) Boiling pot facing north - disaster from the north.' },
    { q: 'What object lesson did Jeremiah do with a linen waistband?', options: ['Wore it, hid it, found it ruined', 'Burned it', 'Gave it away', 'Washed it'], correct: 0, ref: 'Jeremiah 13:1-11', diff: 'hard' as const, exp: 'Jeremiah 13:1-11: God told Jeremiah to wear a linen waistband, hide it by the Euphrates, later retrieve it ruined - symbolizing Judah\'s pride ruined.' },
    { q: 'What object lesson did Jeremiah do at the potter\'s house?', options: ['Bought a pot', 'Watched potter reshape marred clay', 'Broke a jar', 'Made a pot'], correct: 1, ref: 'Jeremiah 18:1-11', diff: 'medium' as const, exp: 'Jeremiah 18:3-6: Potter reworked a spoiled vessel. God: "Like clay in the potter\'s hand, so are you in my hand, O house of Israel."' },
    { q: 'What did Jeremiah buy during the siege?', options: ['Food', 'A field', 'A horse', 'Weapons'], correct: 1, ref: 'Jeremiah 32:6-15', diff: 'hard' as const, exp: 'Jeremiah 32:9: "I bought the field at Anathoth from Hanamel my cousin, and weighed out the money... seventeen shekels of silver." Sign of future restoration.' },
    { q: 'What is the "new covenant" in Jeremiah?', options: ['Written on stone', 'Written on hearts', 'Only for priests', 'Conditional on obedience'], correct: 1, ref: 'Jeremiah 31:31-34', diff: 'medium' as const, exp: 'Jeremiah 31:33: "I will put my law within them, and I will write it on their hearts. And I will be their God, and they shall be my people."' },
    { q: 'Where was Jeremiah taken after Jerusalem fell?', options: ['Babylon', 'Egypt', 'Assyria', 'Moab'], correct: 1, ref: 'Jeremiah 43:5-7', diff: 'medium' as const, exp: 'Jeremiah 43:5-7: Remnant forced Jeremiah and Baruch to go to Egypt, settling at Tahpanhes.' },
  ]},
];

const lamentationsQuestions = [
  { book: 'Lamentations', topic: 'suffering', testament: 'old' as const, questions: [
    { q: 'What is the structure of Lamentations?', options: ['Prose narrative', 'Five poems, first four acrostic', 'Prophetic oracles', 'Historical account'], correct: 1, ref: 'Lamentations 1-5', diff: 'hard' as const, exp: 'Lamentations 1-4 are acrostic poems (22 verses each, Hebrew alphabet). Chapter 3 has 66 verses (3 per letter). Chapter 5 is 22 verses but not acrostic.' },
    { q: 'Who is traditionally the author?', options: ['David', 'Jeremiah', 'Ezekiel', 'Daniel'], correct: 1, ref: 'Tradition', diff: 'medium' as const, exp: 'Jewish and Christian tradition attributes Lamentations to Jeremiah, written after Jerusalem\'s fall in 586 BC.' },
  ]},
];

const ezekielQuestions = [
  { book: 'Ezekiel', topic: 'prophecy', testament: 'old' as const, questions: [
    { q: 'Where was Ezekiel when he received visions?', options: ['Jerusalem', 'Babylon (by the Chebar canal)', 'Egypt', 'Mount Sinai'], correct: 1, ref: 'Ezekiel 1:1', diff: 'medium' as const, exp: 'Ezekiel 1:1: "In the thirtieth year... I was among the exiles by the Chebar canal."' },
    { q: 'What did Ezekiel see in his first vision?', options: ['A valley of dry bones', 'Four living creatures with wheels', 'A new temple', 'A boiling pot'], correct: 1, ref: 'Ezekiel 1:4-28', diff: 'medium' as const, exp: 'Ezekiel 1: Four living creatures (cherubim) each with four faces (human, lion, ox, eagle), four wings, and wheels within wheels.' },
    { q: 'What was Ezekiel told to eat?', options: ['A scroll', 'Bread', 'Locusts', 'Honey'], correct: 0, ref: 'Ezekiel 2:8-3:3', diff: 'medium' as const, exp: 'Ezekiel 3:1: "Son of man, eat what you find. Eat this scroll, and go, speak to the house of Israel." It tasted sweet as honey.' },
    { q: 'What did Ezekiel do for 390 days?', options: ['Fasted', 'Lay on his left side', 'Preached', 'Prayed'], correct: 1, ref: 'Ezekiel 4:4-5', diff: 'hard' as const, exp: 'Ezekiel 4:4-5: "Lie on your left side... bear the punishment of the house of Israel... 390 days... for the years of their punishment."' },
    { q: 'What is the valley of dry bones?', options: ['A battle site', 'Vision of Israel\'s restoration', 'A burial ground', 'A metaphor for death'], correct: 1, ref: 'Ezekiel 37:1-14', diff: 'medium' as const, exp: 'Ezekiel 37:11-12: "These bones are the whole house of Israel... I will open your graves and raise you from your graves, O my people."' },
    { q: 'What is the theme of Ezekiel 38-39?', options: ['Gog and Magog', 'Temple vision', 'Judgment on nations', 'Restoration'], correct: 0, ref: 'Ezekiel 38-39', diff: 'hard' as const, exp: 'Ezekiel 38-39 describes the battle of Gog and Magog, a future invasion of Israel that God will defeat, showing His holiness.' },
  ]},
];

const danielQuestions = [
  { book: 'Daniel', topic: 'daniel', testament: 'old' as const, questions: [
    { q: 'What were the Hebrew names of Daniel\'s three friends?', options: ['Shadrach, Meshach, Abednego', 'Hananiah, Mishael, Azariah', 'Daniel, Ezra, Nehemiah', 'Abraham, Isaac, Jacob'], correct: 1, ref: 'Daniel 1:6-7', diff: 'medium' as const, exp: 'Daniel 1:6-7: Daniel (Belteshazzar), Hananiah (Shadrach), Mishael (Meshach), Azariah (Abednego).' },
    { q: 'What did Daniel refuse to eat?', options: ['Meat', 'The king\'s food and wine', 'Unclean animals', 'Bread'], correct: 1, ref: 'Daniel 1:8', diff: 'easy' as const, exp: 'Daniel 1:8: "Daniel resolved that he would not defile himself with the king\'s food, or with the wine that he drank."' },
    { q: 'What did Nebuchadnezzar dream about?', options: ['A tree', 'A statue', 'A beast', 'A mountain'], correct: 1, ref: 'Daniel 2:31-35', diff: 'easy' as const, exp: 'Daniel 2:31-35: A great image with head of gold, chest/arms of silver, belly/thighs of bronze, legs of iron, feet of iron/clay. A stone destroyed it.' },
    { q: 'What did the stone represent?', options: ['The Roman Empire', 'God\'s eternal kingdom', 'The Messiah', 'The Church'], correct: 1, ref: 'Daniel 2:44', diff: 'medium' as const, exp: 'Daniel 2:44: "The God of heaven will set up a kingdom that shall never be destroyed... it shall break in pieces all these kingdoms and bring them to an end, and it shall stand forever."' },
    { q: 'What happened to Shadrach, Meshach, and Abednego?', options: ['They were executed', 'They were thrown in a fiery furnace', 'They escaped', 'They became governors'], correct: 1, ref: 'Daniel 3', diff: 'easy' as const, exp: 'Daniel 3: They refused to worship the golden image, were thrown into a furnace heated 7 times hotter, but were unharmed. A fourth figure "like a son of the gods" was with them.' },
    { q: 'What was the writing on the wall?', options: ['Mene, Mene, Tekel, Parsin', 'Holy, Holy, Holy', 'Jesus of Nazareth', 'King of Kings'], correct: 0, ref: 'Daniel 5:25', diff: 'medium' as const, exp: 'Daniel 5:25-28: "Mene, Mene, Tekel, Parsin." Daniel interpreted: God has numbered your kingdom, you are weighed and found wanting, your kingdom is divided to Medes and Persians.' },
    { q: 'What happened to Daniel in the lions\' den?', options: ['He was eaten', 'God shut the lions\' mouths', 'He fought them off', 'He escaped'], correct: 1, ref: 'Daniel 6:22', diff: 'easy' as const, exp: 'Daniel 6:22: "My God sent his angel and shut the lions\' mouths, and they have not harmed me, because I was found blameless before him."' },
    { q: 'What are the four beasts in Daniel 7?', options: ['Four kings/kingdoms', 'Four angels', 'Four prophets', 'Four winds'], correct: 0, ref: 'Daniel 7:17', diff: 'hard' as const, exp: 'Daniel 7:17: "These four great beasts are four kings who shall arise out of the earth." Lion, bear, leopard, terrible beast = Babylon, Medo-Persia, Greece, Rome.' },
    { q: 'What is the "Son of Man" in Daniel 7?', options: ['A human king', 'An angel', 'A divine figure receiving eternal dominion', 'The prophet Daniel'], correct: 2, ref: 'Daniel 7:13-14', diff: 'hard' as const, exp: 'Daniel 7:13-14: "One like a son of man... came to the Ancient of Days... was given dominion and glory and a kingdom, that all peoples, nations, and languages should serve him."' },
  ]},
];

// Minor Prophets
const minorProphetsQuestions = [
  { book: 'Hosea', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What did God tell Hosea to do?', options: ['Marry a prostitute', 'Go to Nineveh', 'Build an altar', 'Fast for 40 days'], correct: 0, ref: 'Hosea 1:2', diff: 'easy' as const, exp: 'Hosea 1:2: "Go, take to yourself a wife of whoredom and have children of whoredom, for the land commits great whoredom by forsaking the Lord."' },
    { q: 'What were the names of Hosea\'s children?', options: ['Jezreel, Lo-Ruhamah, Lo-Ammi', 'Isaac, Jacob, Joseph', 'Hope, Faith, Love', 'Mercy, Grace, Peace'], correct: 0, ref: 'Hosea 1:4,6,9', diff: 'medium' as const, exp: 'Hosea 1:4 (Jezreel - God sows); 1:6 (Lo-Ruhamah - No Mercy); 1:9 (Lo-Ammi - Not My People).' },
  ]},
  
  { book: 'Joel', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What disaster does Joel describe?', options: ['Earthquake', 'Locust plague', 'Flood', 'Fire'], correct: 1, ref: 'Joel 1:4', diff: 'easy' as const, exp: 'Joel 1:4: "What the cutting locust left, the swarming locust has eaten. What the swarming locust left, the hopping locust has eaten..."' },
    { q: 'What famous prophecy is in Joel 2?', options: ['A virgin shall conceive', 'I will pour out my Spirit on all flesh', 'A star shall rise', 'The temple will be rebuilt'], correct: 1, ref: 'Joel 2:28-29', diff: 'medium' as const, exp: 'Joel 2:28-29: "I will pour out my Spirit on all flesh; your sons and daughters shall prophesy..." Quoted by Peter at Pentecost (Acts 2:17-21).' },
  ]},
  
  { book: 'Amos', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What was Amos\'s occupation?', options: ['Priest', 'Shepherd and fig farmer', 'King', 'Scribe'], correct: 1, ref: 'Amos 1:1; 7:14', diff: 'easy' as const, exp: 'Amos 1:1: "Amos, who was among the shepherds of Tekoa." 7:14: "I was no prophet, nor a prophet\'s son, but I was a herdsman and a dresser of sycamore figs."' },
    { q: 'What is the key verse of Amos?', options: ['Amos 5:24 - "Let justice roll down like waters"', 'Amos 3:3 - "Can two walk together?"', 'Amos 4:12 - "Prepare to meet your God"', 'All are key verses'], correct: 3, ref: 'Amos 3:3; 4:12; 5:24', diff: 'medium' as const, exp: 'Amos is known for multiple famous verses: 3:3 (agreement needed), 4:12 (prepare to meet God), 5:24 (justice/righteousness).' },
  ]},
  
  { book: 'Obadiah', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'Against which nation is Obadiah directed?', options: ['Edom', 'Moab', 'Ammon', 'Philistia'], correct: 0, ref: 'Obadiah 1:1', diff: 'medium' as const, exp: 'Obadiah 1:1: "The vision of Obadiah... Thus says the Lord God concerning Edom."' },
  ]},
  
  { book: 'Jonah', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'Where did God tell Jonah to go?', options: ['Nineveh', 'Tarshish', 'Jerusalem', 'Damascus'], correct: 0, ref: 'Jonah 1:2', diff: 'easy' as const, exp: 'Jonah 1:2: "Arise, go to Nineveh, that great city, and call out against it, for their evil has come up before me."' },
    { q: 'Where did Jonah try to flee?', options: ['Tarshish', 'Nineveh', 'Jerusalem', 'Egypt'], correct: 0, ref: 'Jonah 1:3', diff: 'easy' as const, exp: 'Jonah 1:3: "Jonah rose to flee to Tarshish from the presence of the Lord."' },
    { q: 'How long was Jonah in the fish?', options: ['1 day', '3 days and 3 nights', '7 days', '40 days'], correct: 1, ref: 'Jonah 1:17', diff: 'easy' as const, exp: 'Jonah 1:17: "Jonah was in the belly of the fish three days and three nights." Jesus referenced this (Matt 12:40).' },
    { q: 'What was Jonah\'s message to Nineveh?', options: ['"Repent or die"', '"Yet forty days, and Nineveh shall be overthrown!"', '"God loves you"', '"The Messiah is coming"'], correct: 1, ref: 'Jonah 3:4', diff: 'easy' as const, exp: 'Jonah 3:4: "Yet forty days, and Nineveh shall be overthrown!" The people repented and God relented.' },
    { q: 'What plant gave Jonah shade?', options: ['A fig tree', 'A gourd/vine', 'A palm tree', 'An olive tree'], correct: 1, ref: 'Jonah 4:6', diff: 'medium' as const, exp: 'Jonah 4:6: "The Lord God appointed a plant and made it come up over Jonah, that it might be a shade over his head..." (Hebrew: qiqayon, likely castor bean plant).' },
  ]},
  
  { book: 'Micah', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'Where did Micah say the ruler would come from?', options: ['Jerusalem', 'Bethlehem', 'Nazareth', 'Hebron'], correct: 1, ref: 'Micah 5:2', diff: 'easy' as const, exp: 'Micah 5:2: "But you, O Bethlehem Ephrathah, who are too little to be among the clans of Judah, from you shall come forth for me one who is to be ruler in Israel."' },
    { q: 'What does Micah 6:8 say the Lord requires?', options: ['Sacrifices', 'To do justice, love kindness, walk humbly', 'Tithes', 'Fasting'], correct: 1, ref: 'Micah 6:8', diff: 'easy' as const, exp: 'Micah 6:8: "He has told you, O man, what is good; and what does the Lord require of you but to do justice, and to love kindness, and to walk humbly with your God?"' },
  ]},
  
  { book: 'Nahum', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'Against which city is Nahum directed?', options: ['Babylon', 'Nineveh', 'Tyre', 'Sidon'], correct: 1, ref: 'Nahum 1:1', diff: 'medium' as const, exp: 'Nahum 1:1: "An oracle concerning Nineveh. The book of the vision of Nahum of Elkosh."' },
  ]},
  
  { book: 'Habakkuk', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What is Habakkuk\'s complaint?', options: ['God is silent', 'God uses wicked to punish less wicked', 'God is unfair', 'All of the above'], correct: 1, ref: 'Habakkuk 1:13', diff: 'hard' as const, exp: 'Habakkuk 1:13: "You who are of purer eyes than to see evil... why do you idly look at traitors and remain silent when the wicked swallows up the man more righteous than he?"' },
    { q: 'What is the key verse of Habakkuk?', options: ['The righteous shall live by faith', 'The earth will be filled with God\'s glory', 'The Lord is in his holy temple', 'All of the above'], correct: 0, ref: 'Habakkuk 2:4', diff: 'medium' as const, exp: 'Habakkuk 2:4: "The righteous shall live by his faith." Quoted in Romans 1:17; Galatians 3:11; Hebrews 10:38.' },
  ]},
  
  { book: 'Zephaniah', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What is the "day of the Lord" in Zephaniah?', options: ['A day of judgment', 'A day of blessing', 'The Sabbath', 'The Messiah\'s coming'], correct: 0, ref: 'Zephaniah 1:14-18', diff: 'medium' as const, exp: 'Zephaniah 1:14-15: "The great day of the Lord is near... a day of wrath, a day of distress and anguish, a day of ruin and devastation."' },
  ]},
  
  { book: 'Haggai', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What did Haggai tell the people to do?', options: ['Rebuild the temple', 'Repent', 'Return to Jerusalem', 'Fight their enemies'], correct: 0, ref: 'Haggai 1:8', diff: 'easy' as const, exp: 'Haggai 1:8: "Go up to the hills and bring wood and build the house, that I may take pleasure in it and that I may be glorified."' },
    { q: 'Why had the temple work stopped?', options: ['Opposition', 'People focused on own houses', 'Lack of materials', 'Both A and B'], correct: 3, ref: 'Ezra 4; Haggai 1:4', diff: 'medium' as const, exp: 'Haggai 1:4: "Is it a time for you yourselves to dwell in your paneled houses, while this house lies in ruins?" + Ezra 4 opposition.' },
  ]},
  
  { book: 'Zechariah', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What is Zechariah 9:9 about?', options: ['The Messiah riding a donkey', 'Judgment on nations', 'Rebuilding the temple', 'The Holy Spirit'], correct: 0, ref: 'Zechariah 9:9', diff: 'easy' as const, exp: 'Zechariah 9:9: "Rejoice greatly, O daughter of Zion! Behold, your king is coming to you; righteous and having salvation is he, humble and mounted on a donkey."' },
    { q: 'What are the two olive trees in Zechariah 4?', options: ['Two prophets', 'Zerubbabel and Joshua (priest/king)', 'Moses and Elijah', 'Two anointed ones'], correct: 3, ref: 'Zechariah 4:11-14', diff: 'hard' as const, exp: 'Zechariah 4:14: "These are the two anointed ones who stand by the Lord of the whole earth." Context: Zerubbabel (governor) and Joshua (high priest).' },
  ]},
  
  { book: 'Malachi', topic: 'prophets', testament: 'old' as const, questions: [
    { q: 'What is the last word of the Old Testament (in Hebrew order)?', options: ['Love', 'Curse', 'Peace', 'Blessing'], correct: 1, ref: 'Malachi 4:6', diff: 'medium' as const, exp: 'Malachi 4:6 (last verse of OT in Christian order): "lest I come and strike the land with a decree of utter destruction (cherem/curse)." In Hebrew Bible order, Chronicles ends the Writings.' },
    { q: 'What does Malachi say about tithing?', options: ['Optional', '"Bring the full tithe into the storehouse"', 'Abolished', 'Only for Levites'], correct: 1, ref: 'Malachi 3:10', diff: 'easy' as const, exp: 'Malachi 3:10: "Bring the full tithe into the storehouse, that there may be food in my house. And thereby put me to the test, says the Lord of hosts."' },
    { q: 'Who will God send before the great day?', options: ['Elijah', 'Moses', 'The Messiah', 'Michael'], correct: 0, ref: 'Malachi 4:5', diff: 'medium' as const, exp: 'Malachi 4:5: "Behold, I will send you Elijah the prophet before the great and awesome day of the Lord comes." Jesus said John the Baptist fulfilled this (Matt 11:14; 17:12-13).' },
  ]},
];

// ============================================
// NEW TESTAMENT QUESTIONS
// ============================================

// Matthew
const matthewQuestions = [
  { book: 'Matthew', topic: 'jesus-birth', testament: 'new' as const, questions: [
    { q: 'Who was Joseph\'s father?', options: ['Jacob', 'Heli', 'Matthan', 'Eleazar'], correct: 0, ref: 'Matthew 1:16', diff: 'medium' as const, exp: 'Matthew 1:16: "Jacob the father of Joseph the husband of Mary, of whom Jesus was born, who is called Christ." (Luke 3:23 says Heli - likely Mary\'s father).' },
    { q: 'How many generations from Abraham to David?', options: ['12', '14', '16', '18'], correct: 1, ref: 'Matthew 1:17', diff: 'medium' as const, exp: 'Matthew 1:17: "So all the generations from Abraham to David were fourteen generations..."' },
    { q: 'Who visited Jesus after his birth?', options: ['Shepherds', 'Wise men (Magi)', 'Both', 'Neither'], correct: 2, ref: 'Matthew 2; Luke 2', diff: 'easy' as const, exp: 'Matthew 2: Magi from the east. Luke 2: Shepherds. Both accounts are complementary.' },
    { q: 'What gifts did the Magi bring?', options: ['Gold, frankincense, myrrh', 'Gold, silver, bronze', 'Oil, wine, bread', 'Sheep, goats, cattle'], correct: 0, ref: 'Matthew 2:11', diff: 'easy' as const, exp: 'Matthew 2:11: "They offered him gifts, gold and frankincense and myrrh."' },
    { q: 'Where did Joseph take Mary and Jesus to escape Herod?', options: ['Egypt', 'Nazareth', 'Galilee', 'Jerusalem'], correct: 0, ref: 'Matthew 2:13-15', diff: 'easy' as const, exp: 'Matthew 2:13-15: Angel told Joseph to flee to Egypt until Herod\'s death, fulfilling Hosea 11:1.' },
  ]},
  
  { book: 'Matthew', topic: 'baptism', testament: 'new' as const, questions: [
    { q: 'What did John the Baptist wear?', options: ['Fine linen', 'Camel\'s hair and leather belt', 'Priestly robes', 'Sackcloth'], correct: 1, ref: 'Matthew 3:4', diff: 'easy' as const, exp: 'Matthew 3:4: "John wore a garment of camel\'s hair and a leather belt around his waist." Like Elijah (2 Kings 1:8).' },
    { q: 'What did John eat?', options: ['Bread and fish', 'Locusts and wild honey', 'Manna and quail', 'Fruit and nuts'], correct: 1, ref: 'Matthew 3:4', diff: 'easy' as const, exp: 'Matthew 3:4: "His food was locusts and wild honey."' },
    { q: 'What did John say about Jesus?', options: ['He is a prophet', '"Behold, the Lamb of God"', 'He is Elijah', 'He is the Messiah'], correct: 1, ref: 'John 1:29', diff: 'easy' as const, exp: 'John 1:29: "The next day he saw Jesus coming toward him, and said, \"Behold, the Lamb of God, who takes away the sin of the world!"' },
  ]},
  
  { book: 'Matthew', topic: 'temptation', testament: 'new' as const, questions: [
    { q: 'How long did Jesus fast in the wilderness?', options: ['7 days', '40 days and 40 nights', '3 days', '10 days'], correct: 1, ref: 'Matthew 4:2', diff: 'easy' as const, exp: 'Matthew 4:2: "After fasting forty days and forty nights, he was hungry."' },
    { q: 'What was the first temptation?', options: ['Jump from the temple', 'Turn stones to bread', 'Worship Satan', 'Turn water to wine'], correct: 1, ref: 'Matthew 4:3', diff: 'easy' as const, exp: 'Matthew 4:3: "If you are the Son of God, command these stones to become loaves of bread."' },
    { q: 'How did Jesus respond to each temptation?', options: ['With miracles', 'With Scripture', 'With silence', 'With anger'], correct: 1, ref: 'Matthew 4:4,7,10', diff: 'easy' as const, exp: 'Matthew 4:4,7,10: Jesus quoted Deuteronomy 8:3; 6:16; 6:13. "It is written..."' },
    { q: 'What was the third temptation?', options: ['Turn stones to bread', 'Jump from the temple', 'Worship Satan for all kingdoms', 'Prove you are God\'s Son'], correct: 2, ref: 'Matthew 4:8-9', diff: 'easy' as const, exp: 'Matthew 4:8-9: "All these I will give you, if you will fall down and worship me."' },
  ]},
  
  { book: 'Matthew', topic: 'sermon-on-mount', testament: 'new' as const, questions: [
    { q: 'How many Beatitudes are in Matthew 5?', options: ['7', '8', '9', '10'], correct: 2, ref: 'Matthew 5:3-12', diff: 'medium' as const, exp: 'Matthew 5:3-12 lists nine Beatitudes (some count 8, combining 10-12). Nine distinct "Blessed are" statements.' },
    { q: 'What is the first Beatitude?', options: ['Blessed are the meek', 'Blessed are the poor in spirit', 'Blessed are those who mourn', 'Blessed are the pure in heart'], correct: 1, ref: 'Matthew 5:3', diff: 'easy' as const, exp: 'Matthew 5:3: "Blessed are the poor in spirit, for theirs is the kingdom of heaven."' },
    { q: '"You are the salt of the earth" - what happens if salt loses its taste?', options: ['It becomes sweet', 'It is thrown out and trampled', 'It becomes bitter', 'It regains flavor'], correct: 1, ref: 'Matthew 5:13', diff: 'easy' as const, exp: 'Matthew 5:13: "But if salt has lost its taste, how shall its saltiness be restored? It is no longer good for anything except to be thrown out and trampled under people\'s feet."' },
    { q: '"You are the light of the world" - where should a lamp be placed?', options: ['Under a basket', 'On a stand', 'In a cupboard', 'Hidden'], correct: 1, ref: 'Matthew 5:15', diff: 'easy' as const, exp: 'Matthew 5:15: "Nor do people light a lamp and put it under a basket, but on a stand, and it gives light to all in the house."' },
    { q: 'What does Jesus say about the Law?', options: ['Abolished it', 'Came to fulfill it', 'Changed it', 'Ignored it'], correct: 1, ref: 'Matthew 5:17', diff: 'easy' as const, exp: 'Matthew 5:17: "Do not think that I have come to abolish the Law or the Prophets; I have not come to abolish them but to fulfill them."' },
    { q: 'What is the Lord\'s Prayer also called?', options: ['The Disciples\' Prayer', 'The Model Prayer', 'The Our Father', 'All of the above'], correct: 3, ref: 'Matthew 6:9-13', diff: 'easy' as const, exp: 'Matthew 6:9-13 is commonly called the Lord\'s Prayer, the Disciples\' Prayer, the Model Prayer, or the Our Father.' },
    { q: 'Where does Jesus say "where your treasure is, there your heart will be also"?', options: ['Matthew 6:21', 'Matthew 5:21', 'Matthew 7:21', 'Luke 12:34'], correct: 0, ref: 'Matthew 6:21', diff: 'easy' as const, exp: 'Matthew 6:21: "For where your treasure is, there your heart will be also." Also in Luke 12:34.' },
    { q: 'What is the Golden Rule?', options: ['Love your neighbor', 'Do unto others as you would have them do unto you', 'Judge not', 'Ask and it will be given'], correct: 1, ref: 'Matthew 7:12', diff: 'easy' as const, exp: 'Matthew 7:12: "So whatever you wish that others would do to you, do also to them, for this is the Law and the Prophets."' },
    { q: 'What are the two gates/ways?', options: ['Wide gate to destruction, narrow gate to life', 'One gate for Jews, one for Gentiles', 'Gate of law, gate of grace', 'Old covenant, new covenant'], correct: 0, ref: 'Matthew 7:13-14', diff: 'easy' as const, exp: 'Matthew 7:13-14: "Enter by the narrow gate. For the gate is wide and the way is easy that leads to destruction... the gate is narrow and the way is hard that leads to life."' },
    { q: 'How does the Sermon end?', options: ['With a parable', 'Crowds were astonished at his teaching', 'Jesus healed everyone', 'Jesus went to Jerusalem'], correct: 1, ref: 'Matthew 7:28-29', diff: 'medium' as const, exp: 'Matthew 7:28-29: "When Jesus finished these sayings, the crowds were astonished at his teaching, for he was teaching them as one who had authority."' },
  ]},
  
  { book: 'Matthew', topic: 'miracles', testament: 'new' as const, questions: [
    { q: 'What was Jesus\' first miracle in Matthew?', options: ['Healing a leper', 'Healing the centurion\'s servant', 'Calming the storm', 'Feeding the 5,000'], correct: 0, ref: 'Matthew 8:1-4', diff: 'medium' as const, exp: 'Matthew 8:1-4: Jesus healed a leper who said "Lord, if you will, you can make me clean." (John 2:1-11 records the first miracle chronologically - water to wine).' },
    { q: 'What did Jesus say to the storm?', options: ['Peace! Be still!', 'Stop!', 'Calm down!', 'In the name of God, stop!'], correct: 0, ref: 'Mark 4:39', diff: 'easy' as const, exp: 'Mark 4:39: "He awoke and rebuked the wind and said to the sea, \'Peace! Be still!\' And the wind ceased, and there was a great calm." (Matthew 8:26 says "rebuked the winds and the sea").' },
    { q: 'Who did Jesus raise from the dead in Matthew?', options: ['Lazarus', 'Jairus\' daughter', 'The widow\'s son', 'Both B and C'], correct: 1, ref: 'Matthew 9:18-26', diff: 'medium' as const, exp: 'Matthew 9:18-26: Jairus\' daughter. (Lazarus in John 11; widow\'s son in Luke 7).' },
    { q: 'What did the woman with the issue of blood do?', options: ['Touched Jesus\' garment', 'Asked for prayer', 'Fell at his feet', 'Shouted from the crowd'], correct: 0, ref: 'Matthew 9:20-22', diff: 'easy' as const, exp: 'Matthew 9:20-22: "She said to herself, \"If I only touch his garment, I will be made well." Jesus turned and said, "Take heart, daughter; your faith has made you well."' },
  ]},
  
  { book: 'Matthew', topic: 'parables', testament: 'new' as const, questions: [
    { q: 'Where is the Parable of the Sower?', options: ['Matthew 13', 'Matthew 5', 'Matthew 18', 'Matthew 25'], correct: 0, ref: 'Matthew 13:3-9', diff: 'easy' as const, exp: 'Matthew 13:3-9: The Parable of the Sower (also in Mark 4, Luke 8).' },
    { q: 'What do the weeds represent in the Parable of the Weeds?', options: ['Bad habits', 'The sons of the evil one', 'Doubts', 'Sins'], correct: 1, ref: 'Matthew 13:38', diff: 'medium' as const, exp: 'Matthew 13:38: "The field is the world, and the good seed is the sons of the kingdom. The weeds are the sons of the evil one."' },
    { q: 'What is the kingdom of heaven like in Matthew 13:31?', options: ['A mustard seed', 'A pearl', 'A treasure', 'A net'], correct: 0, ref: 'Matthew 13:31', diff: 'easy' as const, exp: 'Matthew 13:31-32: "The kingdom of heaven is like a grain of mustard seed... the smallest of all seeds, but when it has grown it is larger than all the garden plants."' },
    { q: 'What did the man do when he found the treasure in the field?', options: ['Told everyone', 'Hid it, sold all he had, bought the field', 'Took it and left', 'Ignored it'], correct: 1, ref: 'Matthew 13:44', diff: 'medium' as const, exp: 'Matthew 13:44: "The kingdom of heaven is like treasure hidden in a field, which a man found and covered up. Then in his joy he goes and sells all that he has and buys that field."' },
    { q: 'Which parable is about forgiving others?', options: ['The Talents', 'The Unforgiving Servant', 'The Ten Virgins', 'The Sheep and Goats'], correct: 1, ref: 'Matthew 18:21-35', diff: 'easy' as const, exp: 'Matthew 18:21-35: The Unforgiving Servant. Peter asked "how often shall my brother sin... forgive?" Jesus said 70x7, then told this parable.' },
    { q: 'How many times did Jesus say to forgive?', options: ['7', '70', '77', '70 times 7'], correct: 3, ref: 'Matthew 18:22', diff: 'easy' as const, exp: 'Matthew 18:22: "I do not say to you seven times, but seventy-seven times" (or seventy times seven).' },
  ]},
  
  { book: 'Matthew', topic: 'transfiguration', testament: 'new' as const, questions: [
    { q: 'Who appeared with Jesus at the Transfiguration?', options: ['Moses and Elijah', 'Abraham and Moses', 'Elijah and Elisha', 'Peter and John'], correct: 0, ref: 'Matthew 17:3', diff: 'easy' as const, exp: 'Matthew 17:3: "And behold, there appeared to them Moses and Elijah, talking with him." Representing Law and Prophets.' },
    { q: 'What did the voice from the cloud say?', options: ['This is my beloved Son', 'Listen to him', 'Both A and B', 'This is the Prophet'], correct: 2, ref: 'Matthew 17:5', diff: 'easy' as const, exp: 'Matthew 17:5: "This is my beloved Son, with whom I am well pleased; listen to him." (Same as baptism + "listen to him").' },
  ]},
  
  { book: 'Matthew', topic: 'passion', testament: 'new' as const, questions: [
    { q: 'Who betrayed Jesus?', options: ['Peter', 'Judas Iscariot', 'Thomas', 'John'], correct: 1, ref: 'Matthew 26:14-16', diff: 'easy' as const, exp: 'Matthew 26:14-16: Judas Iscariot went to chief priests, "What will you give me if I deliver him over to you?" 30 pieces of silver.' },
    { q: 'Where did Jesus pray before his arrest?', options: ['Gethsemane', 'Golgotha', 'The upper room', 'The temple'], correct: 0, ref: 'Matthew 26:36', diff: 'easy' as const, exp: 'Matthew 26:36: "Jesus went with them to a place called Gethsemane..."' },
    { q: 'What did Jesus pray in Gethsemane?', options: ['"Let this cup pass"', '"Not my will but yours"', 'Both', '"Save me from this hour"'], correct: 2, ref: 'Matthew 26:39,42', diff: 'easy' as const, exp: 'Matthew 26:39: "My Father, if it be possible, let this cup pass from me; nevertheless, not as I will, but as you will." Verse 42 repeats.' },
    { q: 'Who denied Jesus three times?', options: ['Judas', 'Peter', 'Thomas', 'John'], correct: 1, ref: 'Matthew 26:69-75', diff: 'easy' as const, exp: 'Matthew 26:69-75: Peter denied Jesus three times before the rooster crowed, then wept bitterly.' },
    { q: 'Who condemned Jesus to death?', options: ['Pilate', 'The Sanhedrin', 'Herod', 'The crowd'], correct: 1, ref: 'Matthew 26:57-66', diff: 'medium' as const, exp: 'Matthew 26:66: The high priest and Sanhedrin condemned him as worthy of death. Pilate formally authorized execution.' },
    { q: 'What was the charge on the cross?', options: ['King of the Jews', 'Blasphemer', 'Son of God', 'False Prophet'], correct: 0, ref: 'Matthew 27:37', diff: 'easy' as const, exp: 'Matthew 27:37: "Over his head they put the charge against him, which read, \"This is Jesus, the King of the Jews."' },
    { q: 'What happened at Jesus\' death?', options: ['Darkness, earthquake, veil torn', 'Lightning', 'Rain', 'Nothing unusual'], correct: 0, ref: 'Matthew 27:45-51', diff: 'easy' as const, exp: 'Matthew 27:45-51: Darkness (noon-3pm), veil torn top to bottom, earthquake, rocks split, tombs opened.' },
    { q: 'Who buried Jesus?', options: ['Joseph of Arimathea', 'Nicodemus', 'Peter', 'John'], correct: 0, ref: 'Matthew 27:57-60', diff: 'easy' as const, exp: 'Matthew 27:57-60: Joseph of Arimathea, a rich disciple, asked Pilate for the body and buried it in his own new tomb.' },
    { q: 'Who were the first witnesses of the resurrection?', options: ['The disciples', 'Mary Magdalene and the other Mary', 'The guards', 'The priests'], correct: 1, ref: 'Matthew 28:1-10', diff: 'easy' as const, exp: 'Matthew 28:1-10: Mary Magdalene and the other Mary went to the tomb, saw the angel, met Jesus.' },
    { q: 'What is the Great Commission?', options: ['Love one another', 'Go and make disciples of all nations', 'Wait for the Spirit', 'Build my church'], correct: 1, ref: 'Matthew 28:19-20', diff: 'easy' as const, exp: 'Matthew 28:19-20: "Go therefore and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit, teaching them to observe all that I have commanded you."' },
  ]},
];

// Mark
const markQuestions = [
  { book: 'Mark', topic: 'miracles', testament: 'new' as const, questions: [
    { q: 'What is Mark\'s favorite word?', options: ['Love', 'Immediately (euthys)', 'Faith', 'Kingdom'], correct: 1, ref: 'Mark 1:10,12,18,20,21...', diff: 'medium' as const, exp: 'Mark uses "immediately" (Greek euthys) over 40 times, creating a fast-paced, action-oriented narrative.' },
    { q: 'What is the shortest Gospel?', options: ['Matthew', 'Mark', 'Luke', 'John'], correct: 1, ref: 'Canonical', diff: 'easy' as const, exp: 'Mark has 16 chapters, shortest of the four Gospels.' },
    { q: 'What is unique about Mark\'s ending?', options: ['Ends at 16:8 with fear/silence', 'No resurrection appearance', 'Both A and B', 'Ends with ascension'], correct: 2, ref: 'Mark 16:8', diff: 'medium' as const, exp: 'Mark 16:8: "They went out and fled from the tomb, for trembling and astonishment had seized them, and they said nothing to anyone, for they were afraid." Longer ending (16:9-20) is likely later addition.' },
    { q: 'Who is the "young man" at the tomb in Mark 16?', options: ['An angel', 'Jesus', 'John Mark (author)', 'Unknown'], correct: 0, ref: 'Mark 16:5', diff: 'medium' as const, exp: 'Mark 16:5: "Entering the tomb, they saw a young man sitting on the right side, dressed in a white robe." Matthew 28:2-3 calls him an angel.' },
  ]},
];

// Luke
const lukeQuestions = [
  { book: 'Luke', topic: 'birth', testament: 'new' as const, questions: [
    { q: 'Who wrote Luke and Acts?', options: ['Luke the physician', 'Paul', 'John Mark', 'Unknown'], correct: 0, ref: 'Luke 1:1-4; Acts 1:1', diff: 'easy' as const, exp: 'Luke 1:1-4: Written by Luke, "the beloved physician" (Col 4:14), to Theophilus. Acts 1:1 continues the address.' },
    { q: 'Who announced John the Baptist\'s birth?', options: ['Gabriel', 'Michael', 'An unnamed angel', 'The Holy Spirit'], correct: 0, ref: 'Luke 1:11-19', diff: 'easy' as const, exp: 'Luke 1:19: "I am Gabriel. I stand in the presence of God, and I was sent to speak to you and to bring you this good news."' },
    { q: 'Who announced Jesus\' birth to Mary?', options: ['Gabriel', 'Michael', 'An unnamed angel', 'Elizabeth'], correct: 0, ref: 'Luke 1:26-38', diff: 'easy' as const, exp: 'Luke 1:26: "The angel Gabriel was sent from God to a city of Galilee named Nazareth, to a virgin..."' },
    { q: 'What was Mary\'s response?', options: ['"How can this be?"', '"Let it be to me according to your word"', 'Both', '"I am not worthy"'], correct: 2, ref: 'Luke 1:34,38', diff: 'easy' as const, exp: 'Luke 1:34: "How will this be, since I am a virgin?" Verse 38: "Behold, I am the servant of the Lord; let it be to me according to your word."' },
    { q: 'Where did Mary go after the annunciation?', options: ['Bethlehem', 'Egypt', 'Hill country to Elizabeth', 'Jerusalem'], correct: 2, ref: 'Luke 1:39-40', diff: 'easy' as const, exp: 'Luke 1:39-40: Mary visited Elizabeth in the hill country of Judah.' },
    { q: 'What is Mary\'s song called?', options: ['The Magnificat', 'The Benedictus', 'The Nunc Dimittis', 'The Gloria'], correct: 0, ref: 'Luke 1:46-55', diff: 'easy' as const, exp: 'Luke 1:46-55: The Magnificat (Latin for "magnifies" - "My soul magnifies the Lord").' },
    { q: 'What is Zechariah\'s song called?', options: ['The Magnificat', 'The Benedictus', 'The Nunc Dimittis', 'The Gloria'], correct: 1, ref: 'Luke 1:67-79', diff: 'medium' as const, exp: 'Luke 1:67-79: The Benedictus (Latin for "blessed" - "Blessed be the Lord God of Israel").' },
    { q: 'Where was Jesus born according to Luke?', options: ['Nazareth', 'Bethlehem', 'Jerusalem', 'A stable/cave'], correct: 1, ref: 'Luke 2:4-7', diff: 'easy' as const, exp: 'Luke 2:4-7: Joseph went to Bethlehem (city of David) for census. Jesus born there, laid in a manger.' },
    { q: 'Who were the first to hear of Jesus\' birth?', options: ['The Magi', 'Shepherds', 'Herod', 'The priests'], correct: 1, ref: 'Luke 2:8-20', diff: 'easy' as const, exp: 'Luke 2:8-20: Shepherds in the fields heard from angels: "Glory to God in the highest..."' },
    { q: 'What did Simeon say when he saw Jesus?', options: ['The Nunc Dimittis', 'The Benedictus', 'The Magnificat', 'The Gloria'], correct: 0, ref: 'Luke 2:29-32', diff: 'medium' as const, exp: 'Luke 2:29-32: The Nunc Dimittis (Latin "now dismiss" - "Lord, now you are letting your servant depart in peace").' },
    { q: 'How old was Jesus when he stayed at the temple?', options: ['10', '12', '14', '16'], correct: 1, ref: 'Luke 2:42', diff: 'easy' as const, exp: 'Luke 2:42: "When he was twelve years old, they went up according to custom."' },
  ]},
  
  { book: 'Luke', topic: 'parables', testament: 'new' as const, questions: [
    { q: 'Which parable is unique to Luke?', options: ['The Sower', 'The Good Samaritan', 'The Mustard Seed', 'The Talents'], correct: 1, ref: 'Luke 10:25-37', diff: 'medium' as const, exp: 'The Good Samaritan (Luke 10:25-37) is unique to Luke. So are the Prodigal Son, Lost Coin, Rich Man and Lazarus, Pharisee and Tax Collector, etc.' },
    { q: 'In the Prodigal Son, what did the father give the returning son?', options: ['A lecture', 'Best robe, ring, sandals, feast', 'A portion of inheritance', 'A servant'], correct: 1, ref: 'Luke 15:22-23', diff: 'easy' as const, exp: 'Luke 15:22-23: "Bring quickly the best robe, and put it on him, and put a ring on his hand, and shoes on his feet. And bring the fattened calf and kill it, and let us eat and celebrate."' },
    { q: 'In the Rich Man and Lazarus, where did Lazarus go?', options: ['Heaven', 'Abraham\'s bosom', 'Paradise', 'All of the above'], correct: 3, ref: 'Luke 16:22', diff: 'medium' as const, exp: 'Luke 16:22: "The poor man died and was carried by the angels to Abraham\'s side." (KJV: Abraham\'s bosom).' },
    { q: 'Where did the rich man go?', options: ['Heaven', 'Hades', 'Purgatory', 'Nothingness'], correct: 1, ref: 'Luke 16:23', diff: 'medium' as const, exp: 'Luke 16:23: "In Hades, being in torment, he lifted up his eyes and saw Abraham far off and Lazarus at his side."' },
  ]},
  
  { book: 'Luke', topic: 'miracles', testament: 'new' as const, questions: [
    { q: 'Who did Jesus raise at Nain?', options: ['Jairus\' daughter', 'A widow\'s only son', 'Lazarus', 'A centurion\'s servant'], correct: 1, ref: 'Luke 7:11-17', diff: 'medium' as const, exp: 'Luke 7:11-17: Jesus touched the bier, said "Young man, I say to you, arise." The dead man sat up and spoke.' },
    { q: 'Who were the 72 (or 70) sent out?', options: ['Disciples', 'Apostles', 'Others appointed', 'Pharisees'], correct: 2, ref: 'Luke 10:1', diff: 'medium' as const, exp: 'Luke 10:1: "After this the Lord appointed seventy-two others and sent them on ahead of him, two by two, into every town and place where he himself was about to go."' },
  ]},
];

// John
const johnQuestions = [
  { book: 'John', topic: 'prologue', testament: 'new' as const, questions: [
    { q: 'How does John begin?', options: ['The book of the genealogy', 'In the beginning was the Word', 'In those days', 'Since many have undertaken'], correct: 1, ref: 'John 1:1', diff: 'easy' as const, exp: 'John 1:1: "In the beginning was the Word, and the Word was with God, and the Word was God." Echoes Genesis 1:1.' },
    { q: 'Who is the Word (Logos)?', options: ['A created being', 'God', 'An angel', 'A metaphor'], correct: 1, ref: 'John 1:1,14', diff: 'medium' as const, exp: 'John 1:1: "The Word was God." 1:14: "The Word became flesh and dwelt among us."' },
    { q: 'What did the Word do?', options: ['Created all things', 'Became flesh', 'Both A and B', 'Spoke to prophets'], correct: 2, ref: 'John 1:3,14', diff: 'easy' as const, exp: 'John 1:3: "All things were made through him, and without him was not any thing made that was made." 1:14: "The Word became flesh."' },
    { q: 'Who was John the Baptist in John\'s Gospel?', options: ['The Messiah', 'Elijah', 'A witness to the light', 'The Prophet'], correct: 2, ref: 'John 1:6-8', diff: 'easy' as const, exp: 'John 1:6-8: "There was a man sent from God, whose name was John. He came as a witness, to bear witness about the light."' },
  ]},
  
  { book: 'John', topic: 'signs', testament: 'new' as const, questions: [
    { q: 'How many "signs" does John record?', options: ['5', '7', '10', '12'], correct: 1, ref: 'John 2-11', diff: 'medium' as const, exp: 'John records 7 signs: 1) Water to wine (2:1-11), 2) Official\'s son healed (4:46-54), 3) Lame man at Bethesda (5:1-15), 4) Feeding 5000 (6:1-14), 5) Walking on water (6:16-21), 6) Man born blind (9:1-41), 7) Lazarus raised (11:1-44).' },
    { q: 'What is the purpose of the signs?', options: ['To amaze people', 'To show power', 'That you may believe Jesus is the Christ', 'To fulfill prophecy'], correct: 2, ref: 'John 20:30-31', diff: 'medium' as const, exp: 'John 20:30-31: "These are written so that you may believe that Jesus is the Christ, the Son of God, and that by believing you may have life in his name."' },
    { q: 'What is the first "I am" statement?', options: ['I am the bread of life', 'I am the light of the world', 'I am the door', 'I am the good shepherd'], correct: 0, ref: 'John 6:35', diff: 'easy' as const, exp: 'John 6:35: "Jesus said to them, \"I am the bread of life; whoever comes to me shall not hunger, and whoever believes in me shall never thirst."' },
    { q: 'What is the last "I am" statement before the cross?', options: ['I am the true vine', 'I am the way, truth, life', 'I am the resurrection and life', 'I am the good shepherd'], correct: 0, ref: 'John 15:1', diff: 'medium' as const, exp: 'John 15:1: "I am the true vine, and my Father is the vinedresser." (Spoken on way to Gethsemane after Last Supper).' },
  ]},
  
  { book: 'John', topic: 'miracles', testament: 'new' as const, questions: [
    { q: 'Who did Jesus heal at Bethesda?', options: ['A blind man', 'A lame man (38 years)', 'A deaf man', 'A leper'], correct: 1, ref: 'John 5:1-15', diff: 'medium' as const, exp: 'John 5:5: "One man was there who had been an invalid for thirty-eight years." Jesus said "Rise, take up your bed and walk."' },
    { q: 'Who did Jesus heal born blind?', options: ['Bartimaeus', 'A man in John 9', 'A man in Mark 8', 'A man in Luke 18'], correct: 1, ref: 'John 9:1-41', diff: 'medium' as const, exp: 'John 9:1: "As he passed by, he saw a man blind from birth." Jesus made mud, anointed eyes, sent to Siloam. Man saw.' },
    { q: 'What was the Pharisees\' reaction to the healing of the blind man?', options: ['Believed', 'Investigated and expelled him', 'Praised God', 'Ignored it'], correct: 1, ref: 'John 9:13-34', diff: 'medium' as const, exp: 'John 9:22: Parents feared the Jews (agreed to put out of synagogue anyone confessing Jesus as Christ). 9:34: "They cast him out."' },
    { q: 'What did Jesus say about the blind man\'s blindness?', options: ['Punishment for sin', 'That the works of God might be displayed', 'Caused by parents\' sin', 'Random'], correct: 1, ref: 'John 9:3', diff: 'medium' as const, exp: 'John 9:3: "Neither this man nor his parents sinned, but that the works of God might be displayed in him."' },
    { q: 'What did Jesus say at Lazarus\'s tomb?', options: ['"Lazarus, come out!"', '"Rise up!"', '"Awake!"', '"Live!"'], correct: 0, ref: 'John 11:43', diff: 'easy' as const, exp: 'John 11:43: "When he had said these things, he cried out with a loud voice, \"Lazarus, come out!"' },
  ]},
  
  { book: 'John', topic: 'upper-room', testament: 'new' as const, questions: [
    { q: 'What did Jesus wash at the Last Supper?', options: ['The dishes', 'The disciples\' feet', 'His hands', 'The bread'], correct: 1, ref: 'John 13:4-5', diff: 'easy' as const, exp: 'John 13:4-5: "Jesus rose from supper. He laid aside his outer garments... and began to wash the disciples\' feet."' },
    { q: 'What did Jesus say about washing feet?', options: ['Only I can do this', 'You also ought to wash one another\'s feet', 'This is a sacrament', 'Do this in memory of me'], correct: 1, ref: 'John 13:14-15', diff: 'easy' as const, exp: 'John 13:14-15: "If I then, your Lord and Teacher, have washed your feet, you also ought to wash one another\'s feet. For I have given you an example."' },
    { q: 'What is the "new commandment"?', options: ['Love one another', 'Wash feet', 'Take communion', 'Preach the gospel'], correct: 0, ref: 'John 13:34', diff: 'easy' as const, exp: 'John 13:34: "A new commandment I give to you, that you love one another: just as I have loved you, you also are to love one another."' },
    { q: 'Who would betray Jesus?', options: ['Peter', 'Judas', 'Thomas', 'John'], correct: 1, ref: 'John 13:21-30', diff: 'easy' as const, exp: 'John 13:26: "It is he to whom I will give this morsel of bread when I have dipped it." Jesus gave it to Judas.' },
    { q: 'Who would deny Jesus?', options: ['Judas', 'Peter', 'Thomas', 'John'], correct: 1, ref: 'John 13:38', diff: 'easy' as const, exp: 'John 13:38: "Will you lay down your life for me? Truly, truly, I say to you, the rooster will not crow till you have denied me three times." (To Peter).' },
    { q: 'What is Jesus\' promise in John 14:2-3?', options: ['He will send the Spirit', 'He will come again', 'He is preparing a place', 'All of the above'], correct: 3, ref: 'John 14:1-3', diff: 'easy' as const, exp: 'John 14:2-3: "In my Father\'s house are many rooms... I go to prepare a place for you... I will come again and will take you to myself."' },
    { q: 'Who is the Helper (Paraclete)?', options: ['Jesus', 'The Holy Spirit', 'An angel', 'The Father'], correct: 1, ref: 'John 14:16,26; 15:26; 16:7', diff: 'medium' as const, exp: 'John 14:26: "The Helper, the Holy Spirit, whom the Father will send in my name, he will teach you all things and bring to your remembrance all that I have said."' },
    { q: 'What does Jesus say about the vine and branches?', options: ['I am the vine, you are the branches', 'Abide in me', 'Apart from me you can do nothing', 'All of the above'], correct: 3, ref: 'John 15:1-5', diff: 'easy' as const, exp: 'John 15:5: "I am the vine; you are the branches. Whoever abides in me and I in him, he it is that bears much fruit, for apart from me you can do nothing."' },
    { q: 'What is Jesus\' high priestly prayer in John 17 about?', options: ['Himself', 'His disciples', 'All believers', 'All of the above'], correct: 3, ref: 'John 17', diff: 'medium' as const, exp: 'John 17: Jesus prays for Himself (1-5), His disciples (6-19), and all future believers (20-26) - unity, glory, love.' },
  ]},
  
  { book: 'John', topic: 'passion', testament: 'new' as const, questions: [
    { q: 'Where was Jesus arrested?', options: ['Gethsemane', 'The upper room', 'The temple', 'A garden across the Kidron'], correct: 3, ref: 'John 18:1', diff: 'medium' as const, exp: 'John 18:1: "Jesus went out with his disciples across the Kidron Valley, where there was a garden, which he and his disciples entered."' },
    { q: 'What did Jesus say when they came for him?', options: ['"I am he"', '"I am Jesus"', '"Why do you seek me?"', '"Let these men go"'], correct: 0, ref: 'John 18:5-6', diff: 'medium' as const, exp: 'John 18:5-6: "Jesus said to them, \"I am he.\" Judas... stood with them. When Jesus said to them, "I am he," they drew back and fell to the ground." (Divine "I AM").' },
    { q: 'What did Peter do?', options: ['Cut off Malchus\' ear', 'Fled', 'Denied Jesus', 'Both A and C'], correct: 3, ref: 'John 18:10, 17, 25-27', diff: 'easy' as const, exp: 'John 18:10: Peter cut off the high priest\'s servant Malchus\' right ear. John 18:17,25-27: Peter denied Jesus three times.' },
    { q: 'What did Jesus say to Pilate about his kingdom?', options: ['It is of this world', 'It is not of this world', 'It is in Jerusalem', 'It is for Jews only'], correct: 1, ref: 'John 18:36', diff: 'easy' as const, exp: 'John 18:36: "My kingdom is not of this world. If my kingdom were of this world, my servants would have been fighting..."' },
    { q: 'What did Pilate write on the cross?', options: ['Jesus of Nazareth, King of the Jews', 'King of the Jews', 'This is Jesus', 'The King of Israel'], correct: 0, ref: 'John 19:19', diff: 'easy' as const, exp: 'John 19:19: "Pilate also wrote an inscription and put it on the cross. It read, \"Jesus of Nazareth, the King of the Jews."' },
    { q: 'What did Jesus say to his mother from the cross?', options: ['"Woman, behold your son"', '"Mother, I love you"', '"Forgive them"', '"It is finished"'], correct: 0, ref: 'John 19:26-27', diff: 'medium' as const, exp: 'John 19:26-27: "When Jesus saw his mother and the disciple whom he loved standing nearby, he said to his mother, \"Woman, behold, your son!\"" (John to care for her).' },
    { q: 'What were Jesus\' last words?', options: ['"Father, into your hands I commit my spirit"', '"It is finished"', '"My God, my God, why have you forsaken me?"', '"I thirst"'], correct: 1, ref: 'John 19:30', diff: 'easy' as const, exp: 'John 19:30: "When Jesus had received the sour wine, he said, \"It is finished,\" and he bowed his head and gave up his spirit." (Tetelestai - paid in full).' },
    { q: 'Who took Jesus\' body?', options: ['Joseph of Arimathea and Nicodemus', 'Peter and John', 'The women', 'The soldiers'], correct: 0, ref: 'John 19:38-42', diff: 'medium' as const, exp: 'John 19:39: "Nicodemus also, who earlier had come to Jesus by night, came bringing a mixture of myrrh and aloes, about seventy-five pounds in weight."' },
    { q: 'Who was the first to see the risen Jesus in John?', options: ['Peter', 'John', 'Mary Magdalene', 'Thomas'], correct: 2, ref: 'John 20:11-18', diff: 'easy' as const, exp: 'John 20:14-16: Mary Magdalene weeping at tomb, turned and saw Jesus but didn\'t recognize him until he said "Mary."' },
    { q: 'What did Jesus say to Thomas?', options: ['"Blessed are those who have not seen and yet have believed"', '"Put your finger here"', '"Do not doubt but believe"', 'All of the above'], correct: 3, ref: 'John 20:27-29', diff: 'easy' as const, exp: 'John 20:27: "Put your finger here, and see my hands... Do not disbelieve, but believe." 20:29: "Blessed are those who have not seen and yet have believed."' },
    { q: 'What did Jesus do in John 21?', options: ['Appeared by Sea of Galilee', 'Restored Peter', 'Miraculous catch of fish', 'All of the above'], correct: 3, ref: 'John 21', diff: 'easy' as const, exp: 'John 21: 153 fish, breakfast on shore, threefold "Do you love me?" / "Feed my sheep" restoring Peter.' },
  ]},
];

// Acts
const actsQuestions = [
  { book: 'Acts', topic: 'ascension', testament: 'new' as const, questions: [
    { q: 'How long did Jesus appear after resurrection?', options: ['3 days', '40 days', '50 days', '1 year'], correct: 1, ref: 'Acts 1:3', diff: 'easy' as const, exp: 'Acts 1:3: "He presented himself alive to them after his suffering by many proofs, appearing to them during forty days and speaking about the kingdom of God."' },
    { q: 'What did Jesus promise before ascending?', options: ['A kingdom', 'The Holy Spirit', 'His return', 'All of the above'], correct: 1, ref: 'Acts 1:4-5', diff: 'easy' as const, exp: 'Acts 1:4-5: "Wait for the promise of the Father... you will be baptized with the Holy Spirit not many days from now."' },
    { q: 'What did the angels say at the ascension?', options: ['Jesus will return the same way', 'He is not here', 'He has risen', 'Go tell the disciples'], correct: 0, ref: 'Acts 1:11', diff: 'easy' as const, exp: 'Acts 1:11: "Men of Galilee, why do you stand looking into heaven? This Jesus, who was taken up from you into heaven, will come in the same way as you saw him go into heaven."' },
  ]},
  
  { book: 'Acts', topic: 'pentecost', testament: 'new' as const, questions: [
    { q: 'How many believers were in the upper room?', options: ['12', '70', '120', '500'], correct: 2, ref: 'Acts 1:15', diff: 'medium' as const, exp: 'Acts 1:15: "The company of persons was in all about 120."' },
    { q: 'What sound came from heaven at Pentecost?', options: ['Thunder', 'A mighty rushing wind', 'Trumpets', 'Voices'], correct: 1, ref: 'Acts 2:2', diff: 'easy' as const, exp: 'Acts 2:2: "Suddenly there came from heaven a sound like a mighty rushing wind, and it filled the entire house."' },
    { q: 'What appeared on each person?', options: ['Fire', 'Tongues of fire', 'Light', 'Oil'], correct: 1, ref: 'Acts 2:3', diff: 'easy' as const, exp: 'Acts 2:3: "Divided tongues as of fire appeared to them and rested on each one of them."' },
    { q: 'What happened when they were filled with the Spirit?', options: ['They prophesied', 'They spoke in other tongues', 'They healed', 'They preached'], correct: 1, ref: 'Acts 2:4', diff: 'easy' as const, exp: 'Acts 2:4: "They were all filled with the Holy Spirit and began to speak in other tongues as the Spirit gave them utterance."' },
    { q: 'How many were added that day?', options: ['300', '3000', '5000', '120'], correct: 1, ref: 'Acts 2:41', diff: 'easy' as const, exp: 'Acts 2:41: "Those who received his word were baptized, and there were added that day about three thousand souls."' },
  ]},
  
  { book: 'Acts', topic: 'early-church', testament: 'new' as const, questions: [
    { q: 'What characterized the early church?', options: ['Teaching, fellowship, breaking bread, prayers', 'Miracles only', 'Preaching only', 'Giving only'], correct: 0, ref: 'Acts 2:42', diff: 'easy' as const, exp: 'Acts 2:42: "They devoted themselves to the apostles\' teaching and the fellowship, to the breaking of bread and the prayers."' },
    { q: 'What did believers do with their possessions?', options: ['Kept them', 'Sold and distributed to needs', 'Gave to temple', 'Hid them'], correct: 1, ref: 'Acts 2:44-45; 4:32-35', diff: 'medium' as const, exp: 'Acts 2:44-45: "All who believed were together and had all things in common. And they were selling their possessions and belongings and distributing the proceeds to all, as any had need."' },
    { q: 'Who were Ananias and Sapphira?', options: ['Apostles', 'A couple who lied to the Holy Spirit', 'Deacons', 'Prophets'], correct: 1, ref: 'Acts 5:1-11', diff: 'easy' as const, exp: 'Acts 5:1-11: They sold land, kept back part of the price, lied to Peter/Holy Spirit. Both fell dead.' },
    { q: 'Who was chosen to serve the widows?', options: ['The 12 apostles', 'Seven men full of Spirit', 'The priests', 'The elders'], correct: 1, ref: 'Acts 6:1-6', diff: 'easy' as const, exp: 'Acts 6:3: "Pick out from among you seven men of good repute, full of the Spirit and of wisdom, whom we will appoint to this duty." Including Stephen and Philip.' },
    { q: 'Who was the first martyr?', options: ['James', 'Stephen', 'Peter', 'Paul'], correct: 1, ref: 'Acts 7:54-60', diff: 'easy' as const, exp: 'Acts 7:59-60: "And as they were stoning Stephen, he called out, \"Lord Jesus, receive my spirit.\" And falling to his knees he cried out, \"Lord, do not hold this sin against them."' },
  ]},
  
  { book: 'Acts', topic: 'paul', testament: 'new' as const, questions: [
    { q: 'Where was Paul from?', options: ['Jerusalem', 'Tarsus in Cilicia', 'Damascus', 'Antioch'], correct: 1, ref: 'Acts 21:39; 22:3', diff: 'easy' as const, exp: 'Acts 21:39: "I am a Jew, from Tarsus in Cilicia, a citizen of no obscure city."' },
    { q: 'What was Paul\'s Roman name?', options: ['Paulus', 'Saul', 'Silas', 'Sergius'], correct: 0, ref: 'Acts 13:9', diff: 'medium' as const, exp: 'Acts 13:9: "But Saul, who was also called Paul..." Saul = Hebrew name, Paul = Roman name.' },
    { q: 'Who accompanied Paul on his first missionary journey?', options: ['Barnabas', 'Silas', 'Timothy', 'Luke'], correct: 0, ref: 'Acts 13:2', diff: 'easy' as const, exp: 'Acts 13:2: "Set apart for me Barnabas and Saul for the work to which I have called them."' },
    { q: 'Where were they first called Christians?', options: ['Jerusalem', 'Antioch', 'Ephesus', 'Rome'], correct: 1, ref: 'Acts 11:26', diff: 'easy' as const, exp: 'Acts 11:26: "In Antioch the disciples were first called Christians."' },
    { q: 'What happened at Lystra?', options: ['Paul was stoned', 'Paul healed a lame man', 'Both A and B', 'They were worshipped as gods'], correct: 2, ref: 'Acts 14:8-20', diff: 'medium' as const, exp: 'Acts 14:11: Crowd called them gods (Zeus/Hermes) after healing lame man. Acts 14:19: Jews from Antioch/Iconium stoned Paul.' },
    { q: 'What was the Jerusalem Council about?', options: ['Circumcision for Gentiles', 'Food laws', 'Sabbath', 'All of the above'], correct: 0, ref: 'Acts 15', diff: 'medium' as const, exp: 'Acts 15:1: "Some men came down from Judea... \"Unless you are circumcised according to the custom of Moses, you cannot be saved." Council decided Gentiles don\'t need circumcision.' },
    { q: 'What happened at Philippi?', options: ['Lydia converted', 'Earthquake opened prison', 'Jailer converted', 'All of the above'], correct: 3, ref: 'Acts 16', diff: 'easy' as const, exp: 'Acts 16:14-15: Lydia converted. 16:25-34: Earthquake, jailer converted. First European church.' },
    { q: 'Where did Paul preach to philosophers?', options: ['Athens (Areopagus)', 'Corinth', 'Ephesus', 'Rome'], correct: 0, ref: 'Acts 17:16-34', diff: 'easy' as const, exp: 'Acts 17:22: "Paul, standing in the midst of the Areopagus, said: \"Men of Athens, I perceive that in every way you are very religious."' },
    { q: 'How long did Paul stay in Ephesus?', options: ['6 months', '1 year', '2 years', '3 years'], correct: 2, ref: 'Acts 19:10', diff: 'medium' as const, exp: 'Acts 19:10: "This continued for two years, so that all the residents of Asia heard the word of the Lord, both Jews and Greeks."' },
    { q: 'What happened to Paul in Jerusalem?', options: ['Arrested', 'Welcomed', 'Preached freely', 'Left immediately'], correct: 0, ref: 'Acts 21:27-36', diff: 'easy' as const, exp: 'Acts 21:27-36: Jews from Asia stirred up crowd, seized Paul, tried to kill him. Roman commander rescued him.' },
    { q: 'Where did Paul appeal to Caesar?', options: ['Jerusalem', 'Caesarea', 'Rome', 'Ephesus'], correct: 1, ref: 'Acts 25:11', diff: 'medium' as const, exp: 'Acts 25:11: "I appeal to Caesar." Festus said, "To Caesar you have gone."' },
    { q: 'What happened on the voyage to Rome?', options: ['Shipwreck', 'Smooth sailing', 'Mutiny', 'Pirates'], correct: 0, ref: 'Acts 27', diff: 'easy' as const, exp: 'Acts 27: Storm, shipwreck on Malta. All 276 aboard survived. Paul encouraged them, healed many on Malta.' },
    { q: 'How does Acts end?', options: ['Paul dies', 'Paul released', 'Paul under house arrest in Rome, preaching freely', 'Paul goes to Spain'], correct: 2, ref: 'Acts 28:30-31', diff: 'easy' as const, exp: 'Acts 28:30-31: "He lived there two whole years at his own expense, and welcomed all who came to him, proclaiming the kingdom of God and teaching about the Lord Jesus Christ with all boldness and without hindrance."' },
  ]},
];

// Romans
const romansQuestions = [
  { book: 'Romans', topic: 'salvation', testament: 'new' as const, questions: [
    { q: 'What is the theme of Romans?', options: ['Justification by faith', 'The righteousness of God', 'Both A and B', 'Christian living'], correct: 2, ref: 'Romans 1:16-17', diff: 'easy' as const, exp: 'Romans 1:16-17: "The gospel... is the power of God for salvation... For in it the righteousness of God is revealed from faith for faith."' },
    { q: 'What does Romans 3:23 say?', options: ['All have sinned', 'All are justified', 'All will be saved', 'All are righteous'], correct: 0, ref: 'Romans 3:23', diff: 'easy' as const, exp: 'Romans 3:23: "For all have sinned and fall short of the glory of God."' },
    { q: 'How are we justified?', options: ['By works', 'By faith', 'By baptism', 'By law'], correct: 1, ref: 'Romans 3:28; 5:1', diff: 'easy' as const, exp: 'Romans 3:28: "We hold that one is justified by faith apart from works of the law." 5:1: "Since we have been justified by faith, we have peace with God."' },
    { q: 'Who is the example of justification by faith?', options: ['Moses', 'Abraham', 'David', 'Noah'], correct: 1, ref: 'Romans 4', diff: 'medium' as const, exp: 'Romans 4: Abraham believed God, and it was counted to him as righteousness (Gen 15:6). Before circumcision, before law.' },
    { q: 'What does Romans 5:8 say?', options: ['God loves the righteous', 'Christ died for the ungodly', 'We must earn salvation', 'Sin is not serious'], correct: 1, ref: 'Romans 5:8', diff: 'easy' as const, exp: 'Romans 5:8: "But God shows his love for us in that while we were still sinners, Christ died for us."' },
    { q: 'What are the two Adams in Romans 5?', options: ['Adam and Noah', 'Adam and Abraham', 'Adam and Christ', 'Adam and Moses'], correct: 2, ref: 'Romans 5:12-21', diff: 'medium' as const, exp: 'Romans 5:12-21: Adam = sin/death entered. Christ = grace/life. "As in Adam all die, so in Christ shall all be made alive" (1 Cor 15:22).' },
    { q: 'What does Romans 6:23 say?', options: ['The wages of sin is death', 'The gift of God is eternal life', 'Both', 'Neither'], correct: 2, ref: 'Romans 6:23', diff: 'easy' as const, exp: 'Romans 6:23: "For the wages of sin is death, but the free gift of God is eternal life in Christ Jesus our Lord."' },
    { q: 'What is the struggle in Romans 7?', options: ['Wanting to do good but doing evil', 'Faith vs works', 'Jew vs Gentile', 'Law vs grace'], correct: 0, ref: 'Romans 7:15-25', diff: 'medium' as const, exp: 'Romans 7:15: "For I do not understand my own actions. For I do not do what I want, but I do the very thing I hate."' },
    { q: 'What is the key verse of Romans 8?', options: ['No condemnation', 'All things work together for good', 'More than conquerors', 'All of the above'], correct: 3, ref: 'Romans 8:1,28,37', diff: 'easy' as const, exp: 'Romans 8:1: "There is therefore now no condemnation for those who are in Christ Jesus." 8:28: "All things work together for good." 8:37: "More than conquerors."' },
    { q: 'What can separate us from God\'s love?', options: ['Death', 'Life', 'Angels', 'Nothing'], correct: 3, ref: 'Romans 8:38-39', diff: 'easy' as const, exp: 'Romans 8:38-39: "Neither death nor life, nor angels nor rulers, nor things present nor things to come, nor powers... shall be able to separate us from the love of God in Christ Jesus our Lord."' },
  ]},
];

// 1 Corinthians
const corinthians1Questions = [
  { book: '1 Corinthians', topic: 'church-issues', testament: 'new' as const, questions: [
    { q: 'What was the main problem in Corinth?', options: ['Divisions', 'Immorality', 'Lawsuits', 'All of the above'], correct: 3, ref: '1 Corinthians 1-6', diff: 'easy' as const, exp: '1 Corinthians addresses: divisions (1:10-17), immorality (5:1), lawsuits (6:1-8), plus marriage, food offered to idols, spiritual gifts, resurrection.' },
    { q: 'What did Paul say about the cross?', options: ['Foolishness to those perishing', 'Power of God to those being saved', 'Both', 'A stumbling block to Jews'], correct: 2, ref: '1 Corinthians 1:18,23-24', diff: 'easy' as const, exp: '1 Corinthians 1:18: "The word of the cross is folly to those who are perishing, but to us who are being saved it is the power of God."' },
    { q: 'What is the foundation of the church?', options: ['Peter', 'The apostles', 'Jesus Christ', 'The Bible'], correct: 2, ref: '1 Corinthians 3:11', diff: 'easy' as const, exp: '1 Corinthians 3:11: "For no one can lay a foundation other than that which is laid, which is Jesus Christ."' },
    { q: 'What should be done with the immoral man?', options: ['Ignore it', 'Excommunicate/deliver to Satan', 'Pray only', 'Rebuke publicly'], correct: 1, ref: '1 Corinthians 5:5', diff: 'medium' as const, exp: '1 Corinthians 5:5: "You are to deliver this man to Satan for the destruction of the flesh, so that his spirit may be saved in the day of the Lord."' },
    { q: 'What is the body a temple of?', options: ['The Holy Spirit', 'God', 'Christ', 'All of the above'], correct: 0, ref: '1 Corinthians 6:19', diff: 'easy' as const, exp: '1 Corinthians 6:19: "Or do you not know that your body is a temple of the Holy Spirit within you, whom you have from God?"' },
  ]},
  
  { book: '1 Corinthians', topic: 'marriage', testament: 'new' as const, questions: [
    { q: 'What does Paul say about marriage in 1 Corinthians 7?', options: ['Good to marry', 'Good to remain single', 'Both are good', 'Marriage is required'], correct: 2, ref: '1 Corinthians 7', diff: 'medium' as const, exp: '1 Corinthians 7:7-9: "I wish that all were as I myself am [single]. But each has his own gift... To the unmarried and widows I say that it is good for them to remain single... But if they cannot exercise self-control, they should marry."' },
  ]},
  
  { book: '1 Corinthians', topic: 'spiritual-gifts', testament: 'new' as const, questions: [
    { q: 'What is the "more excellent way"?', options: ['Tongues', 'Prophecy', 'Love', 'Knowledge'], correct: 2, ref: '1 Corinthians 12:31', diff: 'easy' as const, exp: '1 Corinthians 12:31: "But earnestly desire the higher gifts. And I will show you a still more excellent way." Chapter 13 = Love.' },
    { q: 'What is the greatest of faith, hope, love?', options: ['Faith', 'Hope', 'Love'], correct: 2, ref: '1 Corinthians 13:13', diff: 'easy' as const, exp: '1 Corinthians 13:13: "So now faith, hope, and love abide, these three; but the greatest of these is love."' },
    { q: 'What does love NOT do? (1 Cor 13:4-7)', options: ['Envy', 'Boast', 'Rejoice in truth', 'Both A and B'], correct: 3, ref: '1 Corinthians 13:4-6', diff: 'easy' as const, exp: '1 Corinthians 13:4-6: "Love is patient and kind; love does not envy or boast; it is not arrogant or rude... does not rejoice at wrongdoing, but rejoices with the truth."' },
    { q: 'What is the purpose of tongues?', options: ['Edify self', 'Sign for unbelievers', 'Prayer language', 'All of the above'], correct: 1, ref: '1 Corinthians 14:22', diff: 'hard' as const, exp: '1 Corinthians 14:22: "Thus tongues are a sign not for believers but for unbelievers, while prophecy is a sign not for unbelievers but for believers."' },
  ]},
  
  { book: '1 Corinthians', topic: 'resurrection', testament: 'new' as const, questions: [
    { q: 'What is the gospel Paul preached?', options: ['Christ died for our sins, was buried, rose on third day', 'Love your neighbor', 'Keep the law', 'Be baptized'], correct: 0, ref: '1 Corinthians 15:3-4', diff: 'easy' as const, exp: '1 Corinthians 15:3-4: "Christ died for our sins in accordance with the Scriptures, that he was buried, that he was raised on the third day in accordance with the Scriptures."' },
    { q: 'Who did the risen Jesus appear to?', options: ['Cephas, the twelve, 500+ brothers, James, all apostles, Paul', 'Only the twelve', 'Only Mary', 'Only Paul'], correct: 0, ref: '1 Corinthians 15:5-8', diff: 'medium' as const, exp: '1 Corinthians 15:5-8: Cephas → twelve → 500+ at once → James → all apostles → Paul (as one untimely born).' },
    { q: 'What if Christ is not risen?', options: ['Faith is futile', 'Still in sins', 'Those who died perished', 'All of the above'], correct: 3, ref: '1 Corinthians 15:17-18', diff: 'easy' as const, exp: '1 Corinthians 15:17: "If Christ has not been raised, your faith is futile and you are still in your sins." 15:18: "Those also who have fallen asleep in Christ have perished."' },
    { q: 'What is the resurrection body like?', options: ['Spiritual, imperishable, glorious, powerful', 'Physical, same as now', 'Ghostly', 'Angelic'], correct: 0, ref: '1 Corinthians 15:42-44', diff: 'medium' as const, exp: '1 Corinthians 15:42-44: "Sown perishable, raised imperishable; sown in dishonor, raised in glory; sown in weakness, raised in power; sown natural body, raised spiritual body."' },
    { q: 'What is the last enemy?', options: ['Satan', 'Sin', 'Death', 'The world'], correct: 2, ref: '1 Corinthians 15:26', diff: 'easy' as const, exp: '1 Corinthians 15:26: "The last enemy to be destroyed is death."' },
    { q: 'What is the victory chant?', options: ['"O death, where is your victory?"', '"O death, where is your sting?"', 'Both', '"Thanks be to God"'], correct: 2, ref: '1 Corinthians 15:55-57', diff: 'easy' as const, exp: '1 Corinthians 15:55-57: "O death, where is your victory? O death, where is your sting?... thanks be to God, who gives us the victory through our Lord Jesus Christ."' },
  ]},
];

// 2 Corinthians
const corinthians2Questions = [
  { book: '2 Corinthians', topic: 'ministry', testament: 'new' as const, questions: [
    { q: 'What is the ministry of reconciliation?', options: ['Preaching the gospel', 'God reconciling the world to Himself in Christ', 'Forgiving others', 'All of the above'], correct: 1, ref: '2 Corinthians 5:18-19', diff: 'medium' as const, exp: '2 Corinthians 5:18-19: "All this is from God, who through Christ reconciled us to himself and gave us the ministry of reconciliation... in Christ God was reconciling the world to himself."' },
    { q: 'What did Paul say about his "thorn in the flesh"?', options: ['It was removed', 'God said "My grace is sufficient"', 'It was a demon', 'It was sickness'], correct: 1, ref: '2 Corinthians 12:7-9', diff: 'medium' as const, exp: '2 Corinthians 12:9: "My grace is sufficient for you, for my power is made perfect in weakness."' },
  ]},
];

// Galatians
const galatiansQuestions = [
  { book: 'Galatians', topic: 'grace', testament: 'new' as const, questions: [
    { q: 'What is the main issue in Galatians?', options: ['Judaizers requiring circumcision', 'Immorality', 'False teachers denying resurrection', 'Division over leaders'], correct: 0, ref: 'Galatians 1:6-9', diff: 'easy' as const, exp: 'Galatians 1:6-7: "You are deserting him who called you in the grace of Christ and are turning to a different gospel... There are some who trouble you and want to distort the gospel of Christ."' },
    { q: 'How did Paul receive the gospel?', options: ['From the apostles', 'By revelation of Jesus Christ', 'From Scripture', 'From Gamaliel'], correct: 1, ref: 'Galatians 1:11-12', diff: 'medium' as const, exp: 'Galatians 1:11-12: "The gospel that was preached by me is not man\'s gospel... I received it through a revelation of Jesus Christ."' },
    { q: 'What does Paul say about justification?', options: ['By faith in Christ, not works of law', 'By faith + works', 'By circumcision', 'By keeping feast days'], correct: 0, ref: 'Galatians 2:16', diff: 'easy' as const, exp: 'Galatians 2:16: "We know that a person is not justified by works of the law but through faith in Jesus Christ... by works of the law no one will be justified."' },
    { q: 'What does "I have been crucified with Christ" mean?', options: ['I died physically', 'My old self died; Christ lives in me', 'I am a martyr', 'I follow the cross'], correct: 1, ref: 'Galatians 2:20', diff: 'easy' as const, exp: 'Galatians 2:20: "I have been crucified with Christ. It is no longer I who live, but Christ who lives in me. And the life I now live in the flesh I live by faith in the Son of God."' },
    { q: 'What is the law\'s purpose?', options: ['To save', 'To show sin, guardian until Christ', 'To give life', 'To replace faith'], correct: 1, ref: 'Galatians 3:19-25', diff: 'medium' as const, exp: 'Galatians 3:24: "The law was our guardian until Christ came, in order that we might be justified by faith."' },
    { q: 'What are the works of the flesh?', options: ['Sexual immorality, idolatry, sorcery, enmity, strife, jealousy, anger, rivalries, dissensions, divisions, envy, drunkenness, orgies', 'Faith, hope, love', 'Prayer, fasting, giving', 'Baptism, communion, church attendance'], correct: 0, ref: 'Galatians 5:19-21', diff: 'medium' as const, exp: 'Galatians 5:19-21 lists the works of the flesh. Contrasted with fruit of the Spirit (5:22-23).' },
    { q: 'What is the fruit of the Spirit?', options: ['Love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control', 'Gifts, talents, abilities', 'Signs and wonders', 'Knowledge, wisdom, understanding'], correct: 0, ref: 'Galatians 5:22-23', diff: 'easy' as const, exp: 'Galatians 5:22-23: "But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control; against such things there is no law."' },
    { q: 'What does Paul say about sowing and reaping?', options: ['Sow to flesh → corruption; sow to Spirit → eternal life', 'Sow money → get rich', 'Sow good works → earn salvation', 'Sow seed → get harvest'], correct: 0, ref: 'Galatians 6:7-8', diff: 'medium' as const, exp: 'Galatians 6:7-8: "Do not be deceived: God is not mocked. For whatever one sows, that will he also reap. For the one who sows to his own flesh will from the flesh reap corruption, but the one who sows to the Spirit will from the Spirit reap eternal life."' },
  ]},
];

// Ephesians
const ephesiansQuestions = [
  { book: 'Ephesians', topic: 'church', testament: 'new' as const, questions: [
    { q: 'What are the spiritual blessings in Ephesians 1?', options: ['Chosen, adopted, redeemed, forgiven, sealed with Spirit', 'Wealth, health, success', 'Miracles, tongues, prophecy', 'All of the above'], correct: 0, ref: 'Ephesians 1:3-14', diff: 'medium' as const, exp: 'Ephesians 1:3-14: Chosen before foundation (v4), predestined for adoption (v5), redemption through blood (v7), forgiveness (v7), sealed with Spirit (v13).' },
    { q: 'What does Ephesians 2:8-9 say?', options: ['Saved by grace through faith, not works', 'Saved by works', 'Saved by law', 'Saved by baptism'], correct: 0, ref: 'Ephesians 2:8-9', diff: 'easy' as const, exp: 'Ephesians 2:8-9: "For by grace you have been saved through faith. And this is not your own doing; it is the gift of God, not a result of works, so that no one may boast."' },
    { q: 'What is the mystery revealed in Ephesians 3?', options: ['Gentiles are fellow heirs', 'Christ is God', 'Resurrection', 'Second coming'], correct: 0, ref: 'Ephesians 3:6', diff: 'medium' as const, exp: 'Ephesians 3:6: "This mystery is that the Gentiles are fellow heirs, members of the same body, and partakers of the promise in Christ Jesus through the gospel."' },
    { q: 'What is the unity of the Spirit?', options: ['One body, one Spirit, one hope, one Lord, one faith, one baptism, one God', 'Same denomination', 'Same worship style', 'Same leaders'], correct: 0, ref: 'Ephesians 4:4-6', diff: 'easy' as const, exp: 'Ephesians 4:4-6: "There is one body and one Spirit... one hope... one Lord, one faith, one baptism, one God and Father of all."' },
    { q: 'What are the gifts Christ gave?', options: ['Apostles, prophets, evangelists, shepherds, teachers', 'Money, time, talent', 'Miracles, healings, tongues', 'All of the above'], correct: 0, ref: 'Ephesians 4:11', diff: 'easy' as const, exp: 'Ephesians 4:11: "He gave the apostles, the prophets, the evangelists, the shepherds and teachers."' },
    { q: 'What is the armor of God?', options: ['Belt of truth, breastplate of righteousness, shoes of gospel, shield of faith, helmet of salvation, sword of Spirit', 'Physical armor', 'Good works', 'Knowledge'], correct: 0, ref: 'Ephesians 6:10-18', diff: 'easy' as const, exp: 'Ephesians 6:14-17: Belt of truth, breastplate of righteousness, shoes of readiness, shield of faith, helmet of salvation, sword of the Spirit (word of God).' },
  ]},
];

// Philippians
const philippiansQuestions = [
  { book: 'Philippians', topic: 'joy', testament: 'new' as const, questions: [
    { q: 'Where was Paul when he wrote Philippians?', options: ['Rome (prison)', 'Ephesus', 'Caesarea', 'Antioch'], correct: 0, ref: 'Philippians 1:7,13', diff: 'medium' as const, exp: 'Philippians 1:13: "It has become known throughout the whole imperial guard..." Written from Roman imprisonment.' },
    { q: 'What is the key theme of Philippians?', options: ['Joy', 'Suffering', 'Humility', 'Giving'], correct: 0, ref: 'Philippians', diff: 'easy' as const, exp: 'Joy/rejoice appears 16+ times in 4 chapters. "Rejoice in the Lord always; again I will say, rejoice" (4:4).' },
    { q: 'What is the Christ hymn in Philippians 2?', options: ['Jesus emptied himself, took servant form, humbled to death on cross, exalted by God', 'Jesus is God', 'Jesus died for sins', 'Jesus rose again'], correct: 0, ref: 'Philippians 2:5-11', diff: 'medium' as const, exp: 'Philippians 2:5-11: Christ Jesus, though in form of God, did not count equality a thing to be grasped, emptied himself, took servant form, humbled to death on cross → God highly exalted him.' },
    { q: 'What does Paul say about his past?', options: ['Count as loss for Christ', 'Proud of achievements', 'Regret it', 'Ignore it'], correct: 0, ref: 'Philippians 3:7-8', diff: 'medium' as const, exp: 'Philippians 3:7-8: "Whatever gain I had, I counted as loss for the sake of Christ... I count everything as loss because of the surpassing worth of knowing Christ Jesus my Lord."' },
    { q: 'What is Paul\'s goal?', options: ['Know Christ and the power of his resurrection', 'Be perfect', 'Suffer more', 'Be famous'], correct: 0, ref: 'Philippians 3:10', diff: 'medium' as const, exp: 'Philippians 3:10: "That I may know him and the power of his resurrection, and may share his sufferings, becoming like him in his death."' },
    { q: 'What does Paul say about anxiety?', options: ['Pray about everything', 'Don\'t worry', 'Trust God', 'All of the above'], correct: 3, ref: 'Philippians 4:6-7', diff: 'easy' as const, exp: 'Philippians 4:6-7: "Do not be anxious about anything, but in everything by prayer and supplication with thanksgiving let your requests be made known to God. And the peace of God... will guard your hearts."' },
    { q: 'What should we think about?', options: ['True, honorable, just, pure, lovely, commendable, excellent, praiseworthy', 'Worldly things', 'Our problems', 'Money'], correct: 0, ref: 'Philippians 4:8', diff: 'easy' as const, exp: 'Philippians 4:8: "Whatever is true, whatever is honorable, whatever is just, whatever is pure, whatever is lovely, whatever is commendable, if there is any excellence, if there is anything worthy of praise, think about these things."' },
    { q: 'What is the secret of contentment?', options: ['Having plenty', 'Being in need', 'I can do all things through Christ who strengthens me', 'Stoicism'], correct: 2, ref: 'Philippians 4:11-13', diff: 'easy' as const, exp: 'Philippians 4:13: "I can do all things through him who strengthens me." In context of learning contentment in any circumstance (v11-12).' },
  ]},
];

// Colossians
const colossiansQuestions = [
  { book: 'Colossians', topic: 'christ', testament: 'new' as const, questions: [
    { q: 'Who is Christ in Colossians 1:15-20?', options: ['Image of invisible God, firstborn of all creation, all things created through/for him', 'A created angel', 'A great teacher', 'A prophet'], correct: 0, ref: 'Colossians 1:15-20', diff: 'medium' as const, exp: 'Colossians 1:15-20: "He is the image of the invisible God, the firstborn of all creation... all things were created through him and for him... in him all things hold together."' },
    { q: 'In whom are all treasures of wisdom hidden?', options: ['Christ', 'Paul', 'The church', 'Angels'], correct: 0, ref: 'Colossians 2:3', diff: 'easy' as const, exp: 'Colossians 2:3: "In whom are hidden all the treasures of wisdom and knowledge."' },
    { q: 'What did Christ do to the record of debt?', options: ['Cancelled it, nailing it to the cross', 'Paid it', 'Ignored it', 'Increased it'], correct: 0, ref: 'Colossians 2:14', diff: 'easy' as const, exp: 'Colossians 2:14: "Canceling the record of debt that stood against us with its legal demands. This he set aside, nailing it to the cross."' },
    { q: 'What are we to seek?', options: ['Things above, where Christ is', 'Earthly things', 'Our own glory', 'Human wisdom'], correct: 0, ref: 'Colossians 3:1', diff: 'easy' as const, exp: 'Colossians 3:1: "If then you have been raised with Christ, seek the things that are above, where Christ is, seated at the right hand of God."' },
  ]},
];

// 1 & 2 Thessalonians
const thessaloniansQuestions = [
  { book: '1 Thessalonians', topic: 'second-coming', testament: 'new' as const, questions: [
    { q: 'What will happen to believers who have died?', options: ['They will rise first', 'They will miss the rapture', 'They are in heaven', 'They are sleeping'], correct: 0, ref: '1 Thessalonians 4:16', diff: 'easy' as const, exp: '1 Thessalonians 4:16: "The dead in Christ will rise first." Then living caught up together (4:17).' },
    { q: 'How will the Lord come?', options: ['Secretly', 'With a shout, voice of archangel, trumpet of God', 'Silently', 'Only for the elect'], correct: 1, ref: '1 Thessalonians 4:16', diff: 'easy' as const, exp: '1 Thessalonians 4:16: "The Lord himself will descend from heaven with a cry of command, with the voice of an archangel, and with the sound of the trumpet of God."' },
    { q: 'What is the day of the Lord like?', options: ['A thief in the night', 'A bright day', 'A scheduled event', 'Only for unbelievers'], correct: 0, ref: '1 Thessalonians 5:2', diff: 'easy' as const, exp: '1 Thessalonians 5:2: "The day of the Lord will come like a thief in the night."' },
  ]},
  
  { book: '2 Thessalonians', topic: 'second-coming', testament: 'new' as const, questions: [
    { q: 'What must happen before the day of the Lord?', options: ['The rebellion, the man of lawlessness revealed', 'The rapture', 'World peace', 'Temple rebuilt'], correct: 0, ref: '2 Thessalonians 2:3', diff: 'hard' as const, exp: '2 Thessalonians 2:3: "That day will not come, unless the rebellion comes first, and the man of lawlessness is revealed, the son of destruction."' },
  ]},
];

// Pastoral Epistles
const pastoralQuestions = [
  { book: '1 Timothy', topic: 'leadership', testament: 'new' as const, questions: [
    { q: 'What are the qualifications for overseers?', options: ['Above reproach, husband of one wife, sober, able to teach, not greedy', 'Wealthy, educated, popular', 'Male only, married, with children', 'All of the above'], correct: 0, ref: '1 Timothy 3:1-7', diff: 'medium' as const, exp: '1 Timothy 3:2-7: "Therefore an overseer must be above reproach, the husband of one wife, sober-minded, self-controlled, respectable, hospitable, able to teach..."' },
    { q: 'What are the qualifications for deacons?', options: ['Dignified, not double-tongued, not addicted to wine, not greedy', 'Same as overseers', 'Any willing person', 'Women only'], correct: 0, ref: '1 Timothy 3:8-13', diff: 'medium' as const, exp: '1 Timothy 3:8-13: "Deacons likewise must be dignified, not double-tongued, not addicted to much wine, not greedy for dishonest gain." Includes wives/women deacons (v11).' },
    { q: 'What is the mystery of godliness?', options: ['Christ manifested in flesh', 'The Trinity', 'The church', 'The resurrection'], correct: 0, ref: '1 Timothy 3:16', diff: 'medium' as const, exp: '1 Timothy 3:16: "Great indeed, we confess, is the mystery of godliness: He was manifested in the flesh, vindicated by the Spirit, seen by angels, proclaimed among the nations, believed on in the world, taken up in glory."' },
    { q: 'What does Paul say about money?', options: ['Root of all evil', 'Love of money is root of all kinds of evil', 'Money is good', 'Give it all away'], correct: 1, ref: '1 Timothy 6:10', diff: 'easy' as const, exp: '1 Timothy 6:10: "For the love of money is a root of all kinds of evils. It is through this craving that some have wandered away from the faith."' },
  ]},
  
  { book: '2 Timothy', topic: 'endurance', testament: 'new' as const, questions: [
    { q: 'What is Paul\'s final charge to Timothy?', options: ['Preach the word', 'Guard the deposit', 'Endure suffering', 'All of the above'], correct: 3, ref: '2 Timothy 4:1-5', diff: 'easy' as const, exp: '2 Timothy 4:1-2: "I charge you in the presence of God and of Christ Jesus... preach the word; be ready in season and out of season; reprove, rebuke, and exhort."' },
    { q: 'What does Paul say about Scripture?', options: ['Inspired by God, profitable for teaching, reproof, correction, training', 'Only historical', 'Contains errors', 'For scholars only'], correct: 0, ref: '2 Timothy 3:16-17', diff: 'easy' as const, exp: '2 Timothy 3:16-17: "All Scripture is breathed out by God and profitable for teaching, for reproof, for correction, and for training in righteousness, that the man of God may be complete."' },
    { q: 'What is Paul\'s final testimony?', options: ['I have fought the good fight, finished the race, kept the faith', 'I have won many converts', 'I have built many churches', 'I have written many letters'], correct: 0, ref: '2 Timothy 4:7', diff: 'easy' as const, exp: '2 Timothy 4:7: "I have fought the good fight, I have finished the race, I have kept the faith."' },
  ]},
  
  { book: 'Titus', topic: 'leadership', testament: 'new' as const, questions: [
    { q: 'Why did Paul leave Titus in Crete?', options: ['To appoint elders in every town', 'To plant churches', 'To collect money', 'To debate false teachers'], correct: 0, ref: 'Titus 1:5', diff: 'easy' as const, exp: 'Titus 1:5: "This is why I left you in Crete, so that you might put what remained into order, and appoint elders in every town as I directed you."' },
  ]},
  
  { book: 'Philemon', topic: 'forgiveness', testament: 'new' as const, questions: [
    { q: 'Who was Onesimus?', options: ['A runaway slave', 'A fellow prisoner', 'Paul\'s son', 'A bishop'], correct: 0, ref: 'Philemon 1:10', diff: 'easy' as const, exp: 'Philemon 1:10: "I appeal to you for my child, Onesimus, whose father I became in my imprisonment." He was Philemon\'s slave who ran away, met Paul, was converted.' },
  ]},
];

// Hebrews
const hebrewsQuestions = [
  { book: 'Hebrews', topic: 'christ', testament: 'new' as const, questions: [
    { q: 'Who wrote Hebrews?', options: ['Paul', 'Unknown (Barnabas, Apollos, Luke suggested)', 'Peter', 'John'], correct: 1, ref: 'Hebrews', diff: 'medium' as const, exp: 'Hebrews is anonymous. Early church debated; Tertullian suggested Barnabas, others Apollos, Luke, or Clement. Origen: "God knows."' },
    { q: 'What is the theme of Hebrews?', options: ['Christ\'s superiority', 'The law', 'Angels', 'The temple'], correct: 0, ref: 'Hebrews', diff: 'easy' as const, exp: 'Hebrews shows Christ is superior to angels (1-2), Moses (3), Joshua (4), Aaron\'s priesthood (5-7), Old Covenant (8-10).' },
    { q: 'What is Jesus called in Hebrews 1:3?', options: ['Radiance of God\'s glory, exact imprint of his nature', 'An angel', 'A prophet', 'A good man'], correct: 0, ref: 'Hebrews 1:3', diff: 'easy' as const, exp: 'Hebrews 1:3: "He is the radiance of the glory of God and the exact imprint of his nature, and he upholds the universe by the word of his power."' },
    { q: 'What is Jesus\' priesthood?', options: ['After the order of Melchizedek', 'After the order of Aaron', 'After the order of Levi', 'Self-appointed'], correct: 0, ref: 'Hebrews 5:6; 7:17', diff: 'medium' as const, exp: 'Hebrews 5:6: "You are a priest forever, after the order of Melchizedek." Psalm 110:4. Superior to Aaronic priesthood.' },
    { q: 'What is the new covenant?', options: ['Better promises, written on hearts', 'Same as old', 'Only for Jews', 'Based on works'], correct: 0, ref: 'Hebrews 8:6-13', diff: 'medium' as const, exp: 'Hebrews 8:6: "Christ has obtained a ministry that is as much more excellent than the old as the covenant he mediates is better, since it is enacted on better promises."' },
    { q: 'What did Christ\'s sacrifice do?', options: ['Once for all, put away sin', 'Repeated annually', 'Covered sin temporarily', 'Only for priests'], correct: 0, ref: 'Hebrews 9:26; 10:10', diff: 'medium' as const, exp: 'Hebrews 9:26: "He has appeared once for all at the end of the ages to put away sin by the sacrifice of himself." 10:10: "We have been sanctified through the offering of the body of Jesus Christ once for all."' },
    { q: 'Who are the heroes of faith in Hebrews 11?', options: ['Abel, Enoch, Noah, Abraham, Sarah, Isaac, Jacob, Joseph, Moses, Rahab, Gideon, Barak, Samson, Jephthah, David, Samuel, prophets', 'Only Abraham', 'Only Moses', 'Only New Testament figures'], correct: 0, ref: 'Hebrews 11', diff: 'medium' as const, exp: 'Hebrews 11 "Hall of Faith": Abel, Enoch, Noah, Abraham, Sarah, Isaac, Jacob, Joseph, Moses, Rahab, Gideon, Barak, Samson, Jephthah, David, Samuel, prophets.' },
    { q: 'What is the "great cloud of witnesses"?', options: ['Angels', 'Hebrews 11 saints', 'Church leaders', 'Martyrs'], correct: 1, ref: 'Hebrews 12:1', diff: 'easy' as const, exp: 'Hebrews 12:1: "Therefore, since we are surrounded by so great a cloud of witnesses, let us also lay aside every weight, and sin which clings so closely, and let us run with endurance the race set before us."' },
    { q: 'What does God do to his children?', options: ['Disciplines them', 'Ignores them', 'Rewards them only', 'Punishes them'], correct: 0, ref: 'Hebrews 12:5-11', diff: 'medium' as const, exp: 'Hebrews 12:6: "For the Lord disciplines the one he loves, and chastises every son whom he receives." Discipline = training/education, not punishment.' },
  ]},
];

// James
const jamesQuestions = [
  { book: 'James', topic: 'faith-works', testament: 'new' as const, questions: [
    { q: 'Who wrote James?', options: ['James the brother of Jesus', 'James the apostle (son of Zebedee)', 'James the son of Alphaeus', 'Unknown'], correct: 0, ref: 'James 1:1', diff: 'medium' as const, exp: 'James 1:1: "James, a servant of God and of the Lord Jesus Christ." Traditionally James the Just, brother of Jesus, leader of Jerusalem church.' },
    { q: 'What does James say about trials?', options: ['Count it all joy', 'Avoid them', 'Complain', 'They are punishment'], correct: 0, ref: 'James 1:2', diff: 'easy' as const, exp: 'James 1:2: "Count it all joy, my brothers, when you meet trials of various kinds, for you know that the testing of your faith produces steadfastness."' },
    { q: 'What should we be?', options: ['Quick to hear, slow to speak, slow to anger', 'Quick to speak, slow to hear', 'Angry', 'Silent'], correct: 0, ref: 'James 1:19', diff: 'easy' as const, exp: 'James 1:19: "Know this, my beloved brothers: let every person be quick to hear, slow to speak, slow to anger."' },
    { q: 'What is pure religion?', options: ['Rituals', 'Visit orphans/widows, keep unstained from world', 'Church attendance', 'Tithing'], correct: 1, ref: 'James 1:27', diff: 'easy' as const, exp: 'James 1:27: "Religion that is pure and undefiled before God the Father is this: to visit orphans and widows in their affliction, and to keep oneself unstained from the world."' },
    { q: 'What does James say about faith and works?', options: ['Faith alone saves', 'Faith without works is dead', 'Works alone save', 'Faith and works are unrelated'], correct: 1, ref: 'James 2:17,26', diff: 'easy' as const, exp: 'James 2:17: "Faith by itself, if it does not have works, is dead." 2:26: "For as the body apart from the spirit is dead, so also faith apart from works is dead."' },
    { q: 'What example does James use?', options: ['Abraham offering Isaac', 'Rahab hiding spies', 'Both', 'Neither'], correct: 2, ref: 'James 2:21-25', diff: 'medium' as const, exp: 'James 2:21: Abraham justified by works when offered Isaac. 2:25: Rahab justified by works when she received messengers.' },
    { q: 'What does James say about the tongue?', options: ['A small member that boasts great things', 'A fire, a world of unrighteousness', 'Untamable', 'All of the above'], correct: 3, ref: 'James 3:5-8', diff: 'medium' as const, exp: 'James 3:5-8: "The tongue is a small member, yet it boasts of great things... a fire... a world of unrighteousness... no human being can tame the tongue."' },
    { q: 'What is the wisdom from above?', options: ['Pure, peaceable, gentle, open to reason, full of mercy, impartial, sincere', 'Cunning, selfish', 'Intellectual', 'Worldly'], correct: 0, ref: 'James 3:17', diff: 'medium' as const, exp: 'James 3:17: "But the wisdom from above is first pure, then peaceable, gentle, open to reason, full of mercy and good fruits, impartial and sincere."' },
    { q: 'What should we do instead of boasting about tomorrow?', options: ['"If the Lord wills, we will live and do this or that"', 'Plan carefully', 'Don\'t plan', 'Trust in riches'], correct: 0, ref: 'James 4:15', diff: 'easy' as const, exp: 'James 4:15: "Instead you ought to say, \"If the Lord wills, we will live and do this or that."' },
    { q: 'What is the prayer of faith?', options: ['Saves the sick', 'Forgives sins', 'Both', 'Neither'], correct: 2, ref: 'James 5:15', diff: 'medium' as const, exp: 'James 5:15: "And the prayer of faith will save the one who is sick, and the Lord will raise him up. And if he has committed sins, he will be forgiven."' },
  ]},
];

// 1 & 2 Peter
const peterQuestions = [
  { book: '1 Peter', topic: 'suffering', testament: 'new' as const, questions: [
    { q: 'To whom was 1 Peter written?', options: ['Jews in Jerusalem', 'Elect exiles of the dispersion', 'Gentiles in Rome', 'All churches'], correct: 1, ref: '1 Peter 1:1', diff: 'medium' as const, exp: '1 Peter 1:1: "To those who are elect exiles of the Dispersion in Pontus, Galatia, Cappadocia, Asia, and Bithynia."' },
    { q: 'What is our inheritance?', options: ['Imperishable, undefiled, unfading, kept in heaven', 'Earthly wealth', 'Health and prosperity', 'Fame'], correct: 0, ref: '1 Peter 1:4', diff: 'easy' as const, exp: '1 Peter 1:4: "To an inheritance that is imperishable, undefiled, and unfading, kept in heaven for you."' },
    { q: 'What should we do with anxiety?', options: ['Cast it on God', 'Worry more', 'Ignore it', 'Meditate'], correct: 0, ref: '1 Peter 5:7', diff: 'easy' as const, exp: '1 Peter 5:7: "Casting all your anxieties on him, because he cares for you."' },
    { q: 'Who is our adversary?', options: ['The devil', 'The world', 'Our flesh', 'Other people'], correct: 0, ref: '1 Peter 5:8', diff: 'easy' as const, exp: '1 Peter 5:8: "Be sober-minded; be watchful. Your adversary the devil prowls around like a roaring lion, seeking someone to devour."' },
  ]},
  
  { book: '2 Peter', topic: 'false-teachers', testament: 'new' as const, questions: [
    { q: 'What does Peter say about Scripture?', options: ['No prophecy comes from human will, but men spoke from God carried by Holy Spirit', 'Written by men', 'Contains myths', 'Only for apostles'], correct: 0, ref: '2 Peter 1:20-21', diff: 'medium' as const, exp: '2 Peter 1:20-21: "No prophecy of Scripture comes from someone\'s own interpretation... men spoke from God as they were carried along by the Holy Spirit."' },
    { q: 'What will happen in the last days?', options: ['Scoffers will come', 'Jesus returns immediately', 'World peace', 'Church triumphs'], correct: 0, ref: '2 Peter 3:3-4', diff: 'medium' as const, exp: '2 Peter 3:3-4: "Scoffers will come in the last days with scoffing, following their own sinful desires. They will say, \"Where is the promise of his coming?"' },
    { q: 'What is God\'s timing?', options: ['One day = 1000 years', 'Immediate', 'Delayed', 'Unknown'], correct: 0, ref: '2 Peter 3:8', diff: 'easy' as const, exp: '2 Peter 3:8: "But do not overlook this one fact, beloved, that with the Lord one day is as a thousand years, and a thousand years as one day."' },
  ]},
];

// 1, 2, 3 John
const johnEpistlesQuestions = [
  { book: '1 John', topic: 'love', testament: 'new' as const, questions: [
    { q: 'What is the test of knowing God?', options: ['Keep his commandments', 'Have spiritual experiences', 'Speak in tongues', 'Give money'], correct: 0, ref: '1 John 2:3', diff: 'easy' as const, exp: '1 John 2:3: "By this we know that we have come to know him, if we keep his commandments."' },
    { q: 'What is the message from the beginning?', options: ['Love one another', 'Believe in Jesus', 'Repent', 'Be baptized'], correct: 0, ref: '1 John 3:11', diff: 'easy' as const, exp: '1 John 3:11: "For this is the message that you have heard from the beginning, that we should love one another."' },
    { q: 'What is God?', options: ['Light', 'Love', 'Both', 'Spirit'], correct: 2, ref: '1 John 1:5; 4:8', diff: 'easy' as const, exp: '1 John 1:5: "God is light, and in him is no darkness at all." 4:8: "Anyone who does not love does not know God, because God is love." 4:16 repeats.' },
    { q: 'How do we know we love God\'s children?', options: ['By loving God and obeying his commandments', 'By feelings', 'By church attendance', 'By giving'], correct: 0, ref: '1 John 5:2', diff: 'medium' as const, exp: '1 John 5:2: "By this we know that we love the children of God, when we love God and obey his commandments."' },
    { q: 'What is the victory that overcomes the world?', options: ['Our faith', 'Our works', 'Our knowledge', 'Our love'], correct: 0, ref: '1 John 5:4', diff: 'easy' as const, exp: '1 John 5:4: "For everyone who has been born of God overcomes the world. And this is the victory that has overcome the world—our faith."' },
    { q: 'What are the three that testify?', options: ['Spirit, water, blood', 'Father, Son, Spirit', 'Faith, hope, love', 'Law, prophets, writings'], correct: 0, ref: '1 John 5:7-8', diff: 'hard' as const, exp: '1 John 5:7-8: "There are three that testify: the Spirit and the water and the blood; and these three agree." (Johannine Comma in KJV not in earliest manuscripts).' },
  ]},
];

// Jude
const judeQuestions = [
  { book: 'Jude', topic: 'contending', testament: 'new' as const, questions: [
    { q: 'What is Jude\'s main exhortation?', options: ['Contend for the faith', 'Love one another', 'Give generously', 'Pray constantly'], correct: 0, ref: 'Jude 1:3', diff: 'easy' as const, exp: 'Jude 1:3: "Beloved, although I was very eager to write to you about our common salvation, I found it necessary to write appealing to you to contend for the faith that was once for all delivered to the saints."' },
    { q: 'Who are the examples of judgment?', options: ['Unbelieving Israel, fallen angels, Sodom/Gomorrah', 'Only angels', 'Only Sodom', 'Pharaoh'], correct: 0, ref: 'Jude 1:5-7', diff: 'medium' as const, exp: 'Jude 1:5-7: Israel in wilderness, angels who left position, Sodom/Gomorrah - all examples of eternal punishment.' },
    { q: 'What is the doxology?', options: ['To him who is able to keep you from stumbling, present you blameless with great joy', 'Glory to God', 'Praise the Lord', 'Amen'], correct: 0, ref: 'Jude 1:24-25', diff: 'easy' as const, exp: 'Jude 1:24-25: "Now to him who is able to keep you from stumbling and to present you blameless before the presence of his glory with great joy, to the only God, our Savior, through Jesus Christ our Lord, be glory, majesty, dominion, and authority."' },
  ]},
];

// Revelation
const revelationQuestions = [
  { book: 'Revelation', topic: 'apocalyptic', testament: 'new' as const, questions: [
    { q: 'Who wrote Revelation?', options: ['John the apostle', 'John the elder', 'Unknown John', 'All are debated'], correct: 3, ref: 'Revelation 1:1', diff: 'medium' as const, exp: 'Revelation 1:1: "The revelation of Jesus Christ, which God gave him to show to his servants... by sending his angel to his servant John." Identity debated: apostle, elder, or other John.' },
    { q: 'Where was John when he received the revelation?', options: ['Patmos', 'Ephesus', 'Jerusalem', 'Rome'], correct: 0, ref: 'Revelation 1:9', diff: 'easy' as const, exp: 'Revelation 1:9: "I, John... was on the island called Patmos on account of the word of God and the testimony of Jesus."' },
    { q: 'What are the seven churches?', options: ['Ephesus, Smyrna, Pergamum, Thyatira, Sardis, Philadelphia, Laodicea', 'Jerusalem, Antioch, Alexandria, Rome, Constantinople, Ephesus, Corinth', 'All in Asia Minor', 'Both A and C'], correct: 3, ref: 'Revelation 1:11', diff: 'easy' as const, exp: 'Revelation 1:11: "To the seven churches... Ephesus, Smyrna, Pergamum, Thyatira, Sardis, Philadelphia, Laodicea." All in western Asia Minor (Turkey).' },
    { q: 'What does Jesus hold in his right hand?', options: ['Seven stars', 'A scroll', 'A sword', 'A scepter'], correct: 0, ref: 'Revelation 1:16', diff: 'easy' as const, exp: 'Revelation 1:16: "In his right hand he held seven stars..." (1:20: stars = angels/messengers of seven churches).' },
    { q: 'What are the four living creatures?', options: ['Lion, ox, man, eagle', 'Cherubim', 'Seraphim', 'Both A and B'], correct: 3, ref: 'Revelation 4:7', diff: 'medium' as const, exp: 'Revelation 4:7: "The first living creature like a lion, the second like an ox, the third with the face of a man, the fourth like an eagle in flight." Like Ezekiel 1.' },
    { q: 'Who is worthy to open the scroll?', options: ['The Lion of Judah, Root of David (Lamb)', 'An angel', 'John', 'The elders'], correct: 0, ref: 'Revelation 5:5-6', diff: 'easy' as const, exp: 'Revelation 5:5-6: "Weep no more; behold, the Lion of the tribe of Judah, the Root of David, has conquered... I saw a Lamb standing, as though it had been slain."' },
    { q: 'What are the four horsemen?', options: ['White (conquest), Red (war), Black (famine), Pale (death)', 'Four angels', 'Four judgments', 'Four spirits'], correct: 0, ref: 'Revelation 6:1-8', diff: 'easy' as const, exp: 'Revelation 6:1-8: First seal = white horse (conquest), second = red (war), third = black (famine), fourth = pale (death/Hades).' },
    { q: 'How many are sealed from Israel?', options: ['144,000', '12,000', '12', '1,000,000'], correct: 0, ref: 'Revelation 7:4', diff: 'easy' as const, exp: 'Revelation 7:4: "144,000 were sealed, from every tribe of the sons of Israel: 12,000 from each tribe."' },
    { q: 'What is the great multitude?', options: ['Numberless, from every nation, in white robes', 'The 144,000', 'Angels', 'Martyrs only'], correct: 0, ref: 'Revelation 7:9', diff: 'easy' as const, exp: 'Revelation 7:9: "A great multitude that no one could number, from every nation, from all tribes and peoples and languages, standing before the throne and before the Lamb, clothed in white robes."' },
    { q: 'What is the number of the beast?', options: ['666', '777', '888', '999'], correct: 0, ref: 'Revelation 13:18', diff: 'easy' as const, exp: 'Revelation 13:18: "This calls for wisdom: let the one who has understanding calculate the number of the beast, for it is the number of a man, and his number is 666."' },
    { q: 'What happens at the seventh trumpet?', options: ['The kingdom of the world becomes Christ\'s', 'The end', 'Silence', 'Judgment'], correct: 0, ref: 'Revelation 11:15', diff: 'medium' as const, exp: 'Revelation 11:15: "The kingdom of the world has become the kingdom of our Lord and of his Christ, and he shall reign forever and ever."' },
    { q: 'Who is the woman in Revelation 12?', options: ['Mary', 'Israel/Church', 'Eve', 'A goddess'], correct: 1, ref: 'Revelation 12:1-6', diff: 'hard' as const, exp: 'Revelation 12:1-6: Woman clothed with sun, moon under feet, crown of 12 stars = Israel/Church. Gives birth to male child (Christ). Dragon (Satan) tries to devour.' },
    { q: 'What is the battle of Armageddon?', options: ['Final battle', 'Gathering of kings for battle', 'Nuclear war', 'Symbolic only'], correct: 1, ref: 'Revelation 16:16', diff: 'medium' as const, exp: 'Revelation 16:16: "And they assembled them at the place that in Hebrew is called Armageddon." (Har Megiddo = Mount Megiddo).' },
    { q: 'What is the new heaven and new earth?', options: ['No more sea, no more death/mourning/crying/pain', 'A renovated earth', 'Heaven only', 'A metaphor'], correct: 0, ref: 'Revelation 21:1-4', diff: 'easy' as const, exp: 'Revelation 21:1-4: "Then I saw a new heaven and a new earth... no more sea... no more death, mourning, crying, or pain, for the former things have passed away."' },
    { q: 'What is the New Jerusalem?', options: ['Cube-shaped city, 12 gates, 12 foundations, gold, gems', 'A metaphor', 'The church', 'Heaven'], correct: 0, ref: 'Revelation 21:9-27', diff: 'hard' as const, exp: 'Revelation 21:16: "The city lies foursquare, its length the same as its width. And he measured the city with his rod, 12,000 stadia." 12 gates (tribes), 12 foundations (apostles).' },
    { q: 'What is the final invitation?', options: ['"Come!" - Let the one who is thirsty come', 'Repent or perish', 'Believe and be baptized', 'Wait for the end'], correct: 0, ref: 'Revelation 22:17', diff: 'easy' as const, exp: 'Revelation 22:17: "The Spirit and the Bride say, \"Come.\" And let the one who hears say, \"Come.\" And let the one who is thirsty come; let the one who desires take the water of life without price."' },
  ]},
];

// ============================================
// COMBINE ALL QUESTION SETS
// ============================================

const allQuestionSets = [
  genesisQuestions, exodusQuestions, leviticusQuestions, numbersQuestions, deuteronomyQuestions,
  joshuaQuestions, judgesQuestions, ruthQuestions, samuelQuestions, kingsQuestions, twoKingsQuestions,
  chroniclesQuestions, postExileQuestions, jobQuestions, psalmsQuestions, proverbsQuestions,
  ecclesiastesQuestions, songQuestions, isaiahQuestions, jeremiahQuestions, lamentationsQuestions,
  ezekielQuestions, danielQuestions, minorProphetsQuestions,
  matthewQuestions, markQuestions, lukeQuestions, johnQuestions, actsQuestions,
  romansQuestions, corinthians1Questions, corinthians2Questions, galatiansQuestions,
  ephesiansQuestions, philippiansQuestions, colossiansQuestions, thessaloniansQuestions,
  pastoralQuestions, hebrewsQuestions, jamesQuestions, peterQuestions,
  johnEpistlesQuestions, judeQuestions, revelationQuestions
];

// ============================================
// GENERATE QUESTIONS
// ============================================

function generateQuestion(type: 'multiple_choice' | 'true_false' | 'match_pairs' | 'fill_blank', 
  q: string, options: string[], correctIndex: number, explanation: string, ref: string, translation: string, 
  book: string, topic: string, testament: 'old' | 'new', difficulty: 'easy' | 'medium' | 'hard') {
  
  const id = randomUUID();
  const optionIds = ['a', 'b', 'c', 'd', 'e', 'f'];
  
  if (type === 'multiple_choice' || type === 'true_false') {
    return {
      id,
      type,
      testament,
      book,
      topic,
      difficulty,
      question: q,
      options: options.map((opt, i) => ({ id: optionIds[i], text: opt })),
      correctOptionId: optionIds[correctIndex],
      explanation,
      scriptureReference: ref,
      translation,
      reviewStatus: 'approved',
      tags: [topic, book.toLowerCase(), difficulty],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } else if (type === 'fill_blank') {
    return {
      id,
      type,
      testament,
      book,
      topic,
      difficulty,
      question: q,
      fillBlankOptions: options,
      correctFillBlankIndex: correctIndex,
      explanation,
      scriptureReference: ref,
      translation,
      reviewStatus: 'approved',
      tags: [topic, book.toLowerCase(), difficulty],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
  // match_pairs handled separately
}

function createMatchPairsQuestion(
  question: string, pairs: { left: string; right: string }[], explanation: string, ref: string, translation: string,
  book: string, topic: string, testament: 'old' | 'new', difficulty: 'easy' | 'medium' | 'hard'
) {
  return {
    id: randomUUID(),
    type: 'match_pairs',
    testament,
    book,
    topic,
    difficulty,
    question,
    matchPairs: pairs,
    explanation,
    scriptureReference: ref,
    translation,
    reviewStatus: 'approved',
    tags: [topic, book.toLowerCase(), difficulty],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// ============================================
// MAIN GENERATION
// ============================================

function main() {
  console.log('📝 Generating Bible Quest questions...\n');
  
  // Track questions by category
  const questionsByFile: Record<string, Array<{ id: string }>> = {
    'old-testament.json': [],
    'new-testament.json': [],
    'characters.json': [],
    'events.json': [],
    'verses.json': [],
    'parables.json': [],
  };
  
  let totalGenerated = 0;
  
  // Process all question sets
  for (const set of allQuestionSets) {
    for (const group of set) {
      const { book, topic, testament, questions } = group;
      
      for (const q of questions) {
        let questionObj: ReturnType<typeof generateQuestion> | ReturnType<typeof createMatchPairsQuestion>;
        
        // Determine file based on book and topic
        let fileName = 'old-testament.json';
        if (testament === 'new') fileName = 'new-testament.json';
        if (topic === 'patriarchs' || topic === 'moses' || topic === 'david' || topic === 'judges' || topic === 'women' || topic === 'paul' || topic === 'mary' || topic === 'disciples' || topic === 'elijah' || topic === 'elisha' || topic === 'solomon') fileName = 'characters.json';
        if (topic === 'creation' || topic === 'flood' || topic === 'babel' || topic === 'plagues' || topic === 'red-sea' || topic === 'jericho' || topic === 'miracles' || topic === 'conquest' || topic === 'return' || topic === 'wall' || topic === 'pentecost' || topic === 'conversion') fileName = 'events.json';
        if (topic === 'psalms' || topic === 'wisdom' || topic === 'promises' || topic === 'courage' || topic === 'grace' || topic === 'love' || topic === 'memory-verses' || topic === 'jesus-identity' || topic === 'salvation' || topic === 'christian-living' || topic === 'promises') fileName = 'verses.json';
        if (topic === 'parables') fileName = 'parables.json';
        
        // Map abbreviated property names to full schema names
        const questionText = q.question || q.q;
        const difficulty = q.difficulty || q.diff;
        const explanation = q.explanation || q.exp;
        const scriptureReference = q.scriptureReference || q.ref;
        const translation = q.translation || 'NIV';
        const options = q.options;
        const correctIndex = q.correct;
        const matchPairs = q.matchPairs || q.pairs;
        const fillBlankOptions = q.fillBlankOptions;
        const correctFillBlankIndex = q.correctFillBlankIndex;
        
        // Validate required fields
        if (!questionText || !difficulty || !explanation || !scriptureReference || !options) {
          console.warn(`Skipping question with missing fields:`, q);
          continue;
        }
        
        if (q.hasOwnProperty('matchPairs') || q.hasOwnProperty('pairs')) {
          questionObj = createMatchPairsQuestion(
            questionText, matchPairs, explanation, scriptureReference, translation,
            book, topic, testament, difficulty
          );
        } else if (q.hasOwnProperty('fillBlankOptions')) {
          questionObj = generateQuestion(
            'fill_blank', questionText, fillBlankOptions, correctFillBlankIndex,
            explanation, scriptureReference, translation, book, topic, testament, difficulty
          );
        } else if (options && options.length === 2 && options[0] === 'True' && options[1] === 'False') {
          questionObj = generateQuestion(
            'true_false', questionText, options, correctIndex,
            explanation, scriptureReference, translation, book, topic, testament, difficulty
          );
        } else {
          questionObj = generateQuestion(
            'multiple_choice', questionText, options, correctIndex,
            explanation, scriptureReference, translation, book, topic, testament, difficulty
          );
        }
        
        if (!questionObj) continue;
        questionsByFile[fileName].push(questionObj);
        totalGenerated++;
      }
    }
  }
  
  // Write files
  for (const [fileName, questions] of Object.entries(questionsByFile)) {
    const filePath = join(QUESTIONS_DIR, fileName);
    const existingContent = readFileSync(filePath, 'utf-8');
    const existingQuestions = JSON.parse(existingContent);
    
    // Merge, avoiding duplicates by ID
    const existingIds = new Set(existingQuestions.map((q: { id: string }) => q.id));
    const newQuestions = questions.filter(q => !existingIds.has(q.id));
    
    const allQuestions = [...existingQuestions, ...newQuestions];
    writeFileSync(filePath, JSON.stringify(allQuestions, null, 2));
    
    console.log(`📁 ${fileName}: ${existingQuestions.length} existing + ${newQuestions.length} new = ${allQuestions.length} total`);
  }
  
  console.log(`\n✅ Generated ${totalGenerated} new questions`);
  console.log(`📊 Total questions across all files: ${Object.values(questionsByFile).reduce((sum, arr) => sum + arr.length, 0) + totalGenerated}`);
}

main();