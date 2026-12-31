// All questions and puzzles. In every question the FIRST option is the correct one; the game shuffles them.

export const PACKS = {
  little:  { label: 'Little kid',        icon: '🧸' },
  kid:     { label: 'Kid',               icon: '🎮' },
  style:   { label: 'Fashion & parties', icon: '👠' },
  design:  { label: 'Design & cities',   icon: '📐' },
  numbers: { label: 'Numbers & facts',   icon: '🧮' },
  life:    { label: 'Law, films & life', icon: '⚖️' },
};

import { EGYPT, EGYPT_KID, EGYPT_LITTLE } from './egypt.js';

// Every second question of a player comes from the Egyptian set for their age.
export const EGYPT_FOR = { little: 'egyptlittle', kid: 'egyptkid' };   // everybody else: 'egypt'

export const QUESTIONS = {
  egypt: EGYPT,
  egyptkid: EGYPT_KID,
  egyptlittle: EGYPT_LITTLE,
  little: [
    ['How many legs does a spider have? 🕷️', '8', '6', '4', '10'],
    ['What do bees make? 🐝', '🍯 Honey', '🥛 Milk', '🧀 Cheese', '🍫 Chocolate'],
    ['Which animal is the biggest?', '🐘 Elephant', '🐕 Dog', '🐈 Cat', '🐁 Mouse'],
    ['What is 5 + 3?', '8', '7', '9', '6'],
    ['Mix blue paint and yellow paint. What colour do you get?', '🟢 Green', '🔴 Red', '🟣 Purple', '🟠 Orange'],
    ['Which one can fly?', '🦅 Eagle', '🐧 Penguin', '🐢 Turtle', '🐟 Fish'],
    ['Which shape has 3 sides?', '🔺 Triangle', '🟦 Square', '🔵 Circle', '⭐ Star'],
    ['What do we call a baby dog? 🐕', 'Puppy', 'Kitten', 'Chick', 'Lamb'],
    ['Which one lives in the sea?', '🐙 Octopus', '🐫 Camel', '🐓 Rooster', '🦁 Lion'],
    ['Which animal is called the "ship of the desert"?', '🐫 Camel', '🐎 Horse', '🐊 Crocodile', '🐐 Goat'],
    ['How many days are in one week?', '7', '5', '10', '12'],
    ['What comes next?  🔴 🔵 🔴 🔵 …', '🔴 Red', '🔵 Blue', '🟢 Green', '🟡 Yellow'],
    ['Which one is a fruit?', '🍌 Banana', '🥕 Carrot', '🥦 Broccoli', '🧅 Onion'],
    ['What can Elsa make with her hands in Frozen?', '❄️ Ice', '🔥 Fire', '🌸 Flowers', '⚡ Lightning'],
    ['Which number comes after 19?', '20', '18', '21', '10'],
    ['What kind of animal is Nemo?', '🐠 Fish', '🐢 Turtle', '🦈 Shark', '🦀 Crab'],
    ['What does a caterpillar turn into? 🐛', '🦋 Butterfly', '🐝 Bee', '🐦 Bird', '🐍 Snake'],
    ['Which animal has a very long neck?', '🦒 Giraffe', '🐷 Pig', '🐸 Frog', '🐻 Bear'],
  ],
  kid: [
    ['Which planet is called the Red Planet?', 'Mars', 'Venus', 'Saturn', 'Mercury'],
    ['How many players of one football team are on the pitch at kick-off?', '11', '10', '9', '12'],
    ['Which is the largest ocean?', 'Pacific', 'Atlantic', 'Indian', 'Arctic'],
    ['In Minecraft, which of these pickaxes can mine obsidian?', 'Diamond', 'Iron', 'Stone', 'Gold'],
    ["What is the name of Harry Potter's owl?", 'Hedwig', 'Dobby', 'Hagrid', 'Scabbers'],
    ['Which shirt number did Mo Salah make famous at Liverpool?', '11', '10', '7', '9'],
    ['What is 7 × 8?', '56', '54', '64', '48'],
    ["Which pharaoh's tomb was found almost untouched in 1922?", 'Tutankhamun', 'Ramses II', 'Khufu', 'Akhenaten'],
    ['What is the largest animal that has ever lived?', 'Blue whale', 'T. rex', 'African elephant', 'Megalodon'],
    ['How many minutes are in two and a half hours?', '150', '120', '130', '180'],
    ['Which superhero is really Peter Parker?', 'Spider-Man', 'Batman', 'Iron Man', 'Superman'],
    ['What is the fastest animal on land?', 'Cheetah', 'Lion', 'Horse', 'Ostrich'],
    ['Which country does pizza come from?', 'Italy', 'France', 'USA', 'Turkey'],
    ['How many bones does an adult human have?', '206', '106', '306', '412'],
    ['What type of Pokémon is Pikachu?', 'Electric', 'Fire', 'Water', 'Grass'],
    ['Egypt is on two continents. Sinai is in which one?', 'Asia', 'Africa', 'Europe', 'Australia'],
    ['What do plants take in from the air to make their food?', 'Carbon dioxide', 'Helium', 'Hydrogen', 'Smoke'],
    ['Which river flows through Cairo?', 'The Nile', 'The Amazon', 'The Euphrates', 'The Danube'],
  ],
  style: [
    ['Which designer is famous for shoes with red soles?', 'Christian Louboutin', 'Jimmy Choo', 'Manolo Blahnik', 'Giuseppe Zanotti'],
    ['In The Devil Wears Prada, what is the magazine called?', 'Runway', 'Vogue', 'Glamour', 'Couture'],
    ['Which house makes the perfume No. 5?', 'Chanel', 'Dior', 'Gucci', 'Lancôme'],
    ['Of the "Big Four" fashion weeks, which one traditionally comes last?', 'Paris', 'New York', 'London', 'Milan'],
    ['Who makes the Birkin bag?', 'Hermès', 'Louis Vuitton', 'Prada', 'Fendi'],
    ['What does LBD stand for in fashion?', 'Little black dress', 'Long blue denim', 'Light beige dress', 'Limited brand design'],
    ['Which fabric is made by worms?', 'Silk', 'Cotton', 'Linen', 'Velvet'],
    ['The invitation says "black tie". What does a man wear?', 'A tuxedo', 'Jeans and a black tie', 'A tracksuit', 'A linen suit'],
    ['What colour does a traditional Indian bride usually wear?', 'Red', 'White', 'Black', 'Blue'],
    ['Which country does Zara come from?', 'Spain', 'Italy', 'France', 'Sweden'],
    ['In which city is the Met Gala held?', 'New York', 'Paris', 'London', 'Los Angeles'],
    ['Which wedding anniversary is the silver one?', '25th', '10th', '40th', '50th'],
    ['A "magnum" of champagne equals how many normal bottles?', '2', '3', '4', '6'],
    ['Which singer wore a dress made of raw meat?', 'Lady Gaga', 'Katy Perry', 'Madonna', 'Rihanna'],
    ['Who sings "Nour El Ain"?', 'Amr Diab', 'Tamer Hosny', 'Mohamed Mounir', 'Hakim'],
    ['What is painted on the hands before an Egyptian wedding?', 'Henna', 'Kohl', 'Gold leaf', 'Saffron'],
    ['Which brand has a Medusa head as its logo?', 'Versace', 'Balenciaga', 'Valentino', 'Armani'],
    ['Pashmina is a fine kind of which material?', 'Cashmere', 'Cotton', 'Silk', 'Linen'],
  ],
  design: [
    ['What is the tallest building in the world?', 'Burj Khalifa', 'Shanghai Tower', 'Empire State Building', 'Makkah Clock Tower'],
    ['Star architect Zaha Hadid was born in which country?', 'Iraq', 'Lebanon', 'Iran', 'Egypt'],
    ['In which city is the Sagrada Família?', 'Barcelona', 'Madrid', 'Lisbon', 'Rome'],
    ['What was the Eiffel Tower built for?', "A world's fair", 'The Olympics', "A king's wedding", 'A radio station'],
    ['On the classic colour wheel, what is opposite blue?', 'Orange', 'Green', 'Red', 'Purple'],
    ['Which museum has a glass pyramid at its entrance?', 'The Louvre', 'The British Museum', 'The Prado', 'The Uffizi'],
    ['Which pattern is Burberry famous for?', 'Checks', 'Polka dots', 'Zebra stripes', 'Flowers'],
    ['How many stripes are on classic Adidas shoes?', '3', '2', '4', '5'],
    ['Who designed the Step Pyramid of Saqqara?', 'Imhotep', 'Tutankhamun', 'Cleopatra', 'Ramses II'],
    ['Which country does IKEA come from?', 'Sweden', 'Denmark', 'Norway', 'Finland'],
    ['A plan has a scale of 1:100. How long is 1 cm in real life?', '1 metre', '10 metres', '10 cm', '100 metres'],
    ['What is a stiletto?', 'A thin high heel', 'A flat sandal', 'A leather belt', 'A silk scarf'],
    ["Which plant inspired the look of the Cairo Tower?", 'The lotus', 'The palm tree', 'The rose', 'The cactus'],
    ['What is the Taj Mahal?', 'A tomb', 'A palace', 'A temple', 'A university'],
    ['Trousers that get very wide below the knee are called…', 'Flares', 'Chinos', 'Leggings', 'Joggers'],
    ['The huge new museum next to the Giza pyramids is the…', 'Grand Egyptian Museum', 'Royal Nile Museum', 'Museum of the Pharaohs', 'Cairo National Gallery'],
    ['Which city has the Colosseum?', 'Rome', 'Athens', 'Istanbul', 'Naples'],
    ['Which colour do you get from black and white?', 'Grey', 'Brown', 'Beige', 'Navy'],
  ],
  numbers: [
    ['What is 15% of 200?', '30', '15', '20', '35'],
    ['Which number comes next?  2, 3, 5, 7, 11 …', '13', '12', '14', '15'],
    ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
    ['What is the chemical symbol for gold?', 'Au', 'Ag', 'Go', 'Gd'],
    ['What is 17 × 6?', '102', '96', '112', '106'],
    ['In which year did the Suez Canal open?', '1869', '1769', '1919', '1956'],
    ['How many minutes are in one day?', '1,440', '1,240', '2,400', '3,600'],
    ['Which number is the Roman numeral L?', '50', '100', '500', '5'],
    ['A bat and a ball cost 1.10 together. The bat costs 1.00 more than the ball. How much is the ball?', '0.05', '0.10', '0.01', '0.15'],
    ['What is the smallest country in the world?', 'Vatican City', 'Monaco', 'Malta', 'San Marino'],
    ['What is half of three quarters?', '3/8', '1/2', '3/4', '1/4'],
    ['Which planet has the shortest day?', 'Jupiter', 'Earth', 'Mars', 'Venus'],
    ['Yesterday was Thursday. What day is it two days after tomorrow?', 'Monday', 'Sunday', 'Tuesday', 'Saturday'],
    ['In which year did euro notes and coins arrive?', '2002', '1995', '1999', '2005'],
    ['What do the three angles of a triangle add up to?', '180°', '90°', '270°', '360°'],
    ['What is the currency of Japan?', 'Yen', 'Won', 'Yuan', 'Baht'],
    ['How fast does light travel, roughly?', '300,000 km per second', '300 km per second', '3,000 km per second', '3 million km per second'],
    ['What is the square root of 144?', '12', '14', '11', '16'],
  ],
  life: [
    ['What does Lady Justice hold in her hands?', 'Scales and a sword', 'A book and a pen', 'A torch and a key', 'A hammer and a scroll'],
    ['In which city is the International Court of Justice?', 'The Hague', 'Geneva', 'New York', 'Brussels'],
    ['What is an alibi?', 'Proof you were somewhere else', 'A secret witness', 'A fake name', 'A prison sentence'],
    ['In which series does lawyer Harvey Specter work?', 'Suits', 'Better Call Saul', 'Boston Legal', 'The Good Wife'],
    ['A lawyer works "pro bono". What does the client pay?', 'Nothing', 'Double', 'Half', 'Only if they win'],
    ['Who sang "Enta Omri"?', 'Umm Kulthum', 'Fairuz', 'Warda', 'Shadia'],
    ['Which Egyptian writer won the Nobel Prize in Literature?', 'Naguib Mahfouz', 'Taha Hussein', 'Tawfiq al-Hakim', 'Yusuf Idris'],
    ['What is the café in Friends called?', 'Central Perk', "MacLaren's", "Monk's Café", 'Luke\'s Diner'],
    ['Which of these clubs plays in red?', 'Al Ahly', 'Zamalek', 'Ismaily', 'Al Masry'],
    ['What is Egyptian taameya made from?', 'Fava beans', 'Chickpeas', 'Lentils', 'Potatoes'],
    ['In which year did the Titanic sink?', '1912', '1905', '1920', '1931'],
    ['What is the family name in The Godfather?', 'Corleone', 'Soprano', 'Montana', 'Gambino'],
    ['Which song has the words "Mama, just killed a man"?', 'Bohemian Rhapsody', 'Hotel California', 'Billie Jean', 'Smooth Criminal'],
    ['Which Egyptian actor starred in Lawrence of Arabia?', 'Omar Sharif', 'Adel Imam', 'Ahmed Zaki', 'Rushdy Abaza'],
    ['In which year did the Berlin Wall fall?', '1989', '1979', '1985', '1993'],
    ["Adel Imam's film Al-Irhab wal-Kabab takes place in which building?", 'The Mogamma', 'Cairo Tower', 'Cairo Opera House', 'Ramses Station'],
    ['Who sang "Imagine"?', 'John Lennon', 'Elton John', 'Paul Simon', 'David Bowie'],
    ['Traditionally, how many people sit on a jury in an American murder trial?', '12', '6', '9', '15'],
  ],
};

export const ROOMS = [
  { name: "Teta's Kitchen",   icon: '🍲', lock: 'sum',    line: 'Something smells good. The door is locked.' },
  { name: 'Khan el-Khalili',  icon: '🏮', lock: 'order',  line: 'Lost in the market. No way out without the code.' },
  { name: 'The Metro',        icon: '🚇', lock: 'song',   line: 'Doors closing. Somebody turned the music up.' },
  { name: 'Inside the Pyramid', icon: '🔺', lock: 'cipher', line: 'It is dark in here, and the walls are talking.' },
  { name: 'The Villa',        icon: '🏡', lock: 'hunt',   line: 'The key is hidden. Shoes on, everybody.' },
  { name: 'Cairo Tower',      icon: '🗼', lock: 'memory', line: 'Almost at the top. Look carefully.' },
];

export const LOCKS = {
  sum:    { name: 'The Shopping Lock', how: 'Work out what each picture is worth. Type the answer to the last line.' },
  order:  { name: 'The Order Lock',    how: 'Put the four things in the right order. Type their numbers as a code.' },
  song:   { name: 'The Music Lock',    how: 'Hear the song, tap the title. First team to get 2 songs opens the lock.' },
  cipher: { name: 'The Pharaoh Lock',  how: 'Use the key to turn the symbols into letters. Type the word.' },
  hunt:   { name: 'The House Hunt',    how: 'Run! Bring ALL the things to the screen, then press the button. The other team checks.' },
  memory: { name: 'The Memory Lock',   how: 'Remember the pictures. Then one disappears. Which one?' },
};

export const ORDERS = [
  { q: 'Oldest first, newest last', items: ['🔺 Great Pyramid', '🏟️ Colosseum', '🗼 Eiffel Tower', '🏙️ Burj Khalifa'] },
  { q: 'Smallest first, biggest last', items: ['🐜 Ant', '🐈 Cat', '🐎 Horse', '🐋 Blue whale'] },
  { q: 'Invented first → invented last', items: ['☎️ Telephone', '📺 Television', '📱 iPhone', '🤖 ChatGPT'] },
  { q: 'Closest to Cairo first, farthest last', items: ['🏖️ Alexandria', '🏛️ Luxor', '⛵ Aswan', '🗽 New York'] },
];
export const CIPHER_WORDS = ['MIDNIGHT', 'FIREWORK', 'PYRAMID', 'KOSHARI', 'COUNTDOWN', 'PHARAOH'];
export const GLYPHS = ['🦅', '👁️', '🐍', '🌊', '🦁', '☀️', '🪲', '🐈', '🌙', '🏺', '🐊', '🪶', '⭐', '🔑', '🐂', '🌴'];
export const HUNTS = [
  ['Something red', 'A spoon', 'One sock', 'Something older than the kids'],
  ['A lemon or an onion', 'Something round', 'A book', 'A shoe that belongs to the other team'],
  ['Something with the number 7 on it', 'A pillow', 'Something green', 'A toothbrush'],
  ['A coin', 'Something that makes light', 'A cup', 'Something with a zip'],
];
export const FOODS = ['🍅', '🍋', '🍆', '🧄', '🥕', '🍉', '🥚', '🥖'];
export const MEMORY = ['🎩', '🎈', '🎂', '🥁', '📸', '🎁', '🕶️', '💍', '👑', '🍕', '🚗', '🐈', '⚽', '🌙', '🔔', '🍉', '🎸', '🧦', '🐫', '🎯'];

// 30-second previews come from Apple's free search. `a` and `m` make sure we got the right recording.
export const SONGS = [
  { t: 'Nour El Ain',      by: 'Amr Diab',      a: /amr diab|عمرو دياب/i,   m: /no+u?r|نور/i,        ar: true },
  { t: 'Tamally Maak',     by: 'Amr Diab',      a: /amr diab|عمرو دياب/i,   m: /tama?l+y|تملي/i,      ar: true },
  { t: 'Ya Tabtab',        by: 'Nancy Ajram',   a: /nancy ajram|نانسي/i,    m: /tab ?tab|طبطب/i,      ar: true },
  { t: 'Ah W Noss',        by: 'Nancy Ajram',   a: /nancy ajram|نانسي/i,    m: /no+u?s+|نص/i,         ar: true },
  { t: '3 Daqat',          by: 'Abu & Yousra',  a: /\babu\b|أبو/i,          m: /da[qk]+at|دقات/i,     ar: true },
  { t: 'Macarena',         by: 'Los del Río',   a: /los del r/i,            m: /macarena/i },
  { t: 'Dancing Queen',    by: 'ABBA',          a: /^abba$/i,               m: /dancing queen/i },
  { t: 'Let It Go',        by: 'Idina Menzel',  a: /idina menzel/i,         m: /let it go/i },
  { t: 'Waka Waka',        by: 'Shakira',       a: /shakira/i,              m: /waka waka/i },
  { t: 'Shape of You',     by: 'Ed Sheeran',    a: /ed sheeran/i,           m: /shape of you/i },
  { t: 'Happy',            by: 'Pharrell Williams', a: /pharrell/i,         m: /^happy/i },
  { t: 'Gangnam Style',    by: 'PSY',           a: /^psy$/i,                m: /gangnam/i },
  { t: 'Despacito',        by: 'Luis Fonsi',    a: /luis fonsi/i,           m: /despacito/i },
  { t: 'Billie Jean',      by: 'Michael Jackson', a: /michael jackson/i,    m: /billie jean/i },
];

export const FAMILY = [
  { name: 'Tuki', team: 0, pack: 'little' }, { name: 'Lina', team: 0, pack: 'style' }, { name: 'Nori', team: 0, pack: 'numbers' },
  { name: 'Shido', team: 1, pack: 'kid' },   { name: 'Rano', team: 1, pack: 'design' }, { name: 'Muus', team: 1, pack: 'life' },
];
