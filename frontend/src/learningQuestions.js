export const LEARNING_TOPICS = [
  "All topics",
  "General Knowledge",
  "Logical Reasoning",
  "Quantitative Aptitude",
  "Science",
  "English",
  "Computer Science",
  "Study Skills",
];

export const LEARNING_LEVELS = [
  "All levels",
  "School",
  "Intermediate",
  "B.Tech / Graduate",
  "Government Exams"
];

export const LEARNING_QUESTIONS = [
  {
    id: "fraction-sum",
    level: "School",
    topic: "Quantitative Aptitude",
    question: "What is 3/4 + 1/8?",
    options: ["4/12", "5/8", "7/8", "1"],
    answer: 2,
    hint: "Write 3/4 as an equivalent fraction with a denominator of 8.",
    explanation: "3/4 is 6/8. Add 1/8 to get 7/8."
  },
  {
    id: "percent-of-eighty",
    level: "School",
    topic: "Quantitative Aptitude",
    question: "What is 15% of 80?",
    options: ["8", "12", "15", "18"],
    answer: 1,
    hint: "Find 10% and 5% separately, then add them.",
    explanation: "10% of 80 is 8 and 5% is 4, so 15% is 12."
  },
  {
    id: "rectangle-perimeter",
    level: "School",
    topic: "Quantitative Aptitude",
    question: "A rectangle is 8 cm long and 3 cm wide. What is its perimeter?",
    options: ["11 cm", "22 cm", "24 cm", "48 cm"],
    answer: 1,
    hint: "Add all four sides: two lengths and two widths.",
    explanation: "The perimeter is 8 + 3 + 8 + 3 = 22 cm."
  },
  {
    id: "photosynthesis-gas",
    level: "School",
    topic: "Science",
    question: "Which gas do plants take in during photosynthesis?",
    options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
    answer: 2,
    hint: "It is the gas people breathe out.",
    explanation: "Plants take in carbon dioxide and use light energy to make sugars."
  },
  {
    id: "largest-planet",
    level: "School",
    topic: "General Knowledge",
    question: "Which planet is the largest in our solar system?",
    options: ["Earth", "Saturn", "Neptune", "Jupiter"],
    answer: 3,
    hint: "Its famous Great Red Spot is a giant storm.",
    explanation: "Jupiter is the largest planet in our solar system."
  },
  {
    id: "water-boiling-point",
    level: "School",
    topic: "Science",
    question: "At sea level, about what temperature does pure water boil?",
    options: ["0°C", "50°C", "100°C", "150°C"],
    answer: 2,
    hint: "This temperature is also the number of centimeters in a meter.",
    explanation: "At standard atmospheric pressure, pure water boils at about 100°C."
  },
  {
    id: "prefix",
    level: "School",
    topic: "English",
    question: "Where is a prefix added to a word?",
    options: ["At the beginning", "In the middle", "At the end", "It replaces the word"],
    answer: 0,
    hint: "The prefix re- turns 'write' into 'rewrite'.",
    explanation: "A prefix goes at the beginning of a word and changes its meaning."
  },
  {
    id: "theyre",
    level: "School",
    topic: "English",
    question: "Choose the sentence that means 'They are going to the library.'",
    options: [
      "Their going to the library.",
      "There going to the library.",
      "They're going to the library.",
      "Theyre going to the library."
    ],
    answer: 2,
    hint: "Look for the contraction that combines 'they' and 'are'.",
    explanation: "'They're' means 'they are'. 'Their' shows belonging, and 'there' points to a place."
  },
  {
    id: "concise",
    level: "Intermediate",
    topic: "English",
    question: "Which word is closest in meaning to 'concise'?",
    options: ["Brief", "Confusing", "Loud", "Decorative"],
    answer: 0,
    hint: "A concise answer uses few words without losing the main idea.",
    explanation: "'Concise' means brief and clear."
  },
  {
    id: "spaced-practice",
    level: "School",
    topic: "Study Skills",
    question: "Which approach usually helps you remember material longer?",
    options: [
      "Study everything once the night before",
      "Review it in shorter sessions over several days",
      "Read the same page without testing yourself",
      "Skip difficult topics"
    ],
    answer: 1,
    hint: "Think about spreading practice out instead of cramming.",
    explanation: "Spaced practice revisits material over time, helping strengthen long-term memory."
  },
  {
    id: "active-recall",
    level: "Intermediate",
    topic: "Study Skills",
    question: "What is a good way to check if you understand a topic?",
    options: [
      "Highlight every sentence",
      "Keep your notes open and reread them",
      "Close your notes and explain the idea from memory",
      "Copy the chapter word for word"
    ],
    answer: 2,
    hint: "Try retrieving the idea without looking at the answer.",
    explanation: "Active recall means bringing information to mind without looking at your notes."
  },
  {
    id: "largest-ocean",
    level: "School",
    topic: "General Knowledge",
    question: "Which is the largest ocean on Earth?",
    options: ["Atlantic", "Indian", "Arctic", "Pacific"],
    answer: 3,
    hint: "It lies between Asia and the Americas.",
    explanation: "The Pacific Ocean is the largest ocean on Earth."
  },
  {
    id: "school-number-pattern",
    level: "School",
    topic: "Logical Reasoning",
    question: "What number comes next: 2, 4, 8, 16, ...?",
    options: ["18", "24", "30", "32"],
    answer: 3,
    hint: "Look at how each number changes to become the next one.",
    explanation: "Each number doubles: 2, 4, 8, 16, then 32."
  },
  {
    id: "school-deduction",
    level: "School",
    topic: "Logical Reasoning",
    question: "All apples are fruits. All fruits grow on plants. What must be true?",
    options: [
      "All plants are apples",
      "All apples grow on plants",
      "All fruits are apples",
      "No apples grow on plants"
    ],
    answer: 1,
    hint: "Follow the two statements from apples to fruits, then to plants.",
    explanation: "If every apple is a fruit and every fruit grows on plants, apples grow on plants."
  },
  {
    id: "school-red-planet",
    level: "School",
    topic: "General Knowledge",
    question: "Which planet is commonly called the Red Planet?",
    options: ["Venus", "Mars", "Mercury", "Neptune"],
    answer: 1,
    hint: "Its reddish appearance comes from iron minerals in its soil.",
    explanation: "Mars is called the Red Planet because iron-rich dust gives its surface a reddish color."
  },
  {
    id: "intermediate-average",
    level: "Intermediate",
    topic: "Quantitative Aptitude",
    question: "The average of 6, 8, 10, and 12 is:",
    options: ["8", "9", "10", "36"],
    answer: 1,
    hint: "Add the four values, then divide by 4.",
    explanation: "(6 + 8 + 10 + 12) ÷ 4 = 36 ÷ 4 = 9."
  },
  {
    id: "intermediate-series",
    level: "Intermediate",
    topic: "Logical Reasoning",
    question: "Find the next number: 1, 4, 9, 16, ...",
    options: ["20", "24", "25", "36"],
    answer: 2,
    hint: "These numbers are squares of counting numbers.",
    explanation: "The pattern is 1², 2², 3², 4², so the next is 5² = 25."
  },
  {
    id: "indian-constitution",
    level: "Intermediate",
    topic: "General Knowledge",
    question: "Which document is the supreme law of India?",
    options: [
      "The Constitution of India",
      "The Union Budget",
      "The Census",
      "The national anthem"
    ],
    answer: 0,
    hint: "It sets out the framework, powers, and principles of India's government.",
    explanation: "The Constitution of India is the country's supreme legal document."
  },
  {
    id: "conditional-english",
    level: "Intermediate",
    topic: "English",
    question: "Complete the sentence: 'If I ___ more time, I would learn another language.'",
    options: ["have", "had", "will have", "am having"],
    answer: 1,
    hint: "This imagined situation uses 'if' with a past-tense verb.",
    explanation: "In this second conditional, 'If I had more time, I would learn...' describes an unreal or imagined situation."
  },
  {
    id: "binary-search",
    level: "B.Tech / Graduate",
    topic: "Computer Science",
    question: "What is the time complexity of binary search on a sorted array?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
    answer: 1,
    hint: "Each comparison cuts the remaining search range roughly in half.",
    explanation: "Halving the search space repeatedly takes O(log n) comparisons."
  },
  {
    id: "bfs-queue",
    level: "B.Tech / Graduate",
    topic: "Computer Science",
    question: "Which data structure is typically used by breadth-first search?",
    options: ["Stack", "Queue", "Heap", "Hash set only"],
    answer: 1,
    hint: "BFS visits nodes in the order they were discovered.",
    explanation: "A queue processes discovered nodes in first-in, first-out order, which gives BFS its level-by-level traversal."
  },
  {
    id: "sql-group-by",
    level: "B.Tech / Graduate",
    topic: "Computer Science",
    question: "In SQL, which clause groups rows that share a value?",
    options: ["ORDER BY", "GROUP BY", "WHERE", "LIMIT"],
    answer: 1,
    hint: "It is commonly paired with aggregate functions such as COUNT or SUM.",
    explanation: "GROUP BY collects rows with matching values so aggregate functions can summarize each group."
  },
  {
    id: "graduate-probability",
    level: "B.Tech / Graduate",
    topic: "Quantitative Aptitude",
    question: "A bag has 2 red and 3 blue balls. What is the chance of drawing a red ball at random?",
    options: ["2/3", "2/5", "3/5", "1/2"],
    answer: 1,
    hint: "Divide the number of red balls by the total number of balls.",
    explanation: "There are 2 red balls out of 5 total, so the probability is 2/5."
  },
  {
    id: "graduate-gdp",
    level: "B.Tech / Graduate",
    topic: "General Knowledge",
    question: "What does Gross Domestic Product (GDP) estimate?",
    options: [
      "The value of final goods and services produced in an economy over a period",
      "The number of people employed by the government",
      "The total land area of a country",
      "The amount of money printed in one year"
    ],
    answer: 0,
    hint: "It is a broad measure of economic output.",
    explanation: "GDP estimates the market value of final goods and services produced within an economy during a period."
  },
  {
    id: "govt-percent",
    level: "Government Exams",
    topic: "Quantitative Aptitude",
    question: "If 25% of a number is 45, what is the number?",
    options: ["112.5", "160", "180", "225"],
    answer: 2,
    hint: "One quarter is 45, so multiply 45 by 4.",
    explanation: "25% is one quarter. The number is 45 × 4 = 180."
  },
  {
    id: "govt-work-rate",
    level: "Government Exams",
    topic: "Quantitative Aptitude",
    question: "A can finish a job in 12 days and B in 6 days. How long together?",
    options: ["3 days", "4 days", "6 days", "9 days"],
    answer: 1,
    hint: "Add their one-day work rates: 1/12 + 1/6.",
    explanation: "Together they complete 1/12 + 2/12 = 1/4 of the job each day, so the job takes 4 days."
  },
  {
    id: "govt-speed",
    level: "Government Exams",
    topic: "Quantitative Aptitude",
    question: "A bus travels 120 km in 2.5 hours. What is its average speed?",
    options: ["42 km/h", "45 km/h", "48 km/h", "50 km/h"],
    answer: 2,
    hint: "Average speed equals distance divided by time.",
    explanation: "120 ÷ 2.5 = 48 km/h."
  },
  {
    id: "govt-ratio",
    level: "Government Exams",
    topic: "Quantitative Aptitude",
    question: "Two parts are in the ratio 2:3 and add up to 40. What is the smaller part?",
    options: ["12", "16", "20", "24"],
    answer: 1,
    hint: "There are 5 equal ratio parts in total.",
    explanation: "Each part is 40 ÷ 5 = 8. The smaller share is 2 × 8 = 16."
  },
  {
    id: "govt-number-series",
    level: "Government Exams",
    topic: "Logical Reasoning",
    question: "Find the next number: 3, 8, 15, 24, ...",
    options: ["32", "33", "35", "36"],
    answer: 2,
    hint: "Compare the gaps between consecutive numbers.",
    explanation: "The gaps are 5, 7, and 9; the next gap is 11, so 24 + 11 = 35."
  },
  {
    id: "govt-directions",
    level: "Government Exams",
    topic: "Logical Reasoning",
    question: "Face north. Turn right, turn right again, then turn left. Which way are you facing?",
    options: ["North", "South", "East", "West"],
    answer: 2,
    hint: "Track each turn one at a time: north → east → south → ?",
    explanation: "A final left turn from south points east."
  },
  {
    id: "govt-syllogism",
    level: "Government Exams",
    topic: "Logical Reasoning",
    question: "All roses are flowers. Some flowers fade quickly. Must some roses fade quickly?",
    options: ["Yes, always", "No, that does not necessarily follow", "Only red roses", "There are no roses"],
    answer: 1,
    hint: "The flowers that fade quickly might be different flowers.",
    explanation: "The statements do not tell us whether any roses are among the flowers that fade quickly."
  },
  {
    id: "govt-coding",
    level: "Government Exams",
    topic: "Logical Reasoning",
    question: "If each letter shifts forward by one (CAT → DBU), how is DOG written?",
    options: ["EPH", "CNG", "FQI", "EOG"],
    answer: 0,
    hint: "Move each letter one place forward in the alphabet.",
    explanation: "D becomes E, O becomes P, and G becomes H, giving EPH."
  },
  {
    id: "constitution-date",
    level: "Government Exams",
    topic: "General Knowledge",
    question: "On which date did the Constitution of India come into effect?",
    options: ["15 August 1947", "26 January 1950", "26 November 1949", "2 October 1950"],
    answer: 1,
    hint: "India celebrates Republic Day on this date.",
    explanation: "The Constitution came into effect on 26 January 1950, celebrated as Republic Day."
  },
  {
    id: "rbi",
    level: "Government Exams",
    topic: "General Knowledge",
    question: "What is the role of the Reserve Bank of India (RBI)?",
    options: [
      "India's central bank",
      "The national railway operator",
      "The body that conducts school exams",
      "The national space agency"
    ],
    answer: 0,
    hint: "It manages monetary policy and regulates banks in India.",
    explanation: "The RBI is India's central bank and is responsible for monetary policy and banking regulation."
  },
  {
    id: "moon-phases",
    level: "Intermediate",
    topic: "Science",
    question: "Why does the Moon appear to change shape during the month?",
    options: [
      "Earth's shadow covers it every night",
      "We see different portions of its sunlit half as it orbits Earth",
      "Clouds cover different parts of it",
      "The Moon changes its actual shape"
    ],
    answer: 1,
    hint: "The Moon is lit by the Sun; think about what changes as it moves around Earth.",
    explanation: "The Moon's phases happen because its position changes, so we see different portions of the half lit by the Sun."
  },
  {
    id: "renewable-energy",
    level: "School",
    topic: "Science",
    question: "Which source can naturally replenish and provide renewable energy?",
    options: ["Coal", "Petrol", "Wind", "Natural gas"],
    answer: 2,
    hint: "This moving air can turn the blades of a turbine.",
    explanation: "Wind is continually produced by atmospheric movement, so it is a renewable energy source."
  },
  {
    id: "unit-price",
    level: "Intermediate",
    topic: "Quantitative Aptitude",
    question: "Three notebooks cost ₹45. At the same price each, what do five notebooks cost?",
    options: ["₹60", "₹65", "₹75", "₹90"],
    answer: 2,
    hint: "First find the price of one notebook.",
    explanation: "One notebook costs ₹45 ÷ 3 = ₹15. Five cost 5 × ₹15 = ₹75."
  },
  {
    id: "musician-student-logic",
    level: "Government Exams",
    topic: "Logical Reasoning",
    question: "Some musicians are students. All students practise daily. What must be true?",
    options: [
      "All musicians practise daily",
      "Some musicians practise daily",
      "No students are musicians",
      "Everyone who practises is a musician"
    ],
    answer: 1,
    hint: "Follow the musicians who are students through the second statement.",
    explanation: "The musicians who are students must practise daily, so at least some musicians practise daily."
  },
  {
    id: "narmada-direction",
    level: "School",
    topic: "General Knowledge",
    question: "Which major Indian river flows west and empties into the Arabian Sea?",
    options: ["Godavari", "Ganga", "Narmada", "Mahanadi"],
    answer: 2,
    hint: "It flows through a rift valley between the Vindhya and Satpura ranges.",
    explanation: "The Narmada flows west through a rift valley and reaches the Arabian Sea."
  },
  {
    id: "fragile-vocabulary",
    level: "Intermediate",
    topic: "English",
    question: "If something is fragile, it is...",
    options: ["Easy to break", "Very colourful", "Hard to find", "Full of energy"],
    answer: 0,
    hint: "Handle a glass ornament gently because it may be this.",
    explanation: "Fragile means easily broken or damaged."
  },
  {
    id: "binary-value",
    level: "B.Tech / Graduate",
    topic: "Computer Science",
    question: "What is the decimal value of the binary number 1011?",
    options: ["9", "10", "11", "13"],
    answer: 2,
    hint: "The place values from right to left are 1, 2, 4, and 8.",
    explanation: "1011₂ is 8 + 0 + 2 + 1, which equals 11."
  },
  {
    id: "retrieval-practice",
    level: "Intermediate",
    topic: "Study Skills",
    question: "After learning a new idea, which habit best checks what you can remember?",
    options: [
      "Read the same paragraph again straight away",
      "Close your notes and explain the idea from memory",
      "Copy the notes in a different colour",
      "Wait until the exam to think about it"
    ],
    answer: 1,
    hint: "Try to bring the idea back without looking at it.",
    explanation: "Retrieval practice strengthens memory by asking your brain to recall information, not just recognize it."
  }
];
