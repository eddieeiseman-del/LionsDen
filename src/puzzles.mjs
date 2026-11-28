// Lion's Den question bank. Unofficial; not affiliated with or endorsed by Penn State.
//
// Format: each prompt lists answers by tier. An entry is
//   'Answer|alias|alias#optional quip'
// Aliases are other spellings people will type. Matching ignores case, spaces,
// punctuation and accents, and forgives small typos (with a confirm step).
// Avoid aliases that two different answers could share (e.g. a bare last name
// shared by two players), or the matcher will pick the first one.
//
// Tiers (low -> high): plankton=Freshman 10, tooclever=Overthinker 15,
// schooler=Upperclass 30, rare=Dean's List 60, deepcut=Alumni 85, krillion=Legend 100.
// Keep ONE krillion (Legend) answer per prompt — it's the designated gem.
// "tooclever" is for the "obscure" answer everybody thinks they alone know.
//
// Days rotate in order starting from SITE.launchDate (src/config.mjs).
// Add a day by appending to DAYS; it joins the rotation automatically.

const day = (...prompts) => prompts;
const q = (text, tiers) => ({ text, tiers });

export const DAYS = [
  day(
    q('Name a famous lion (real or fictional)', {
      plankton: ['Simba', 'Mufasa', 'Scar', 'Nittany Lion|The Nittany Lion', 'Aslan', 'Cowardly Lion|The Cowardly Lion'],
      schooler: ['Nala', 'Alex|Alex the Lion', 'Leo the Lion|MGM Lion|Leo', 'Cecil the Lion|Cecil', 'Elsa the Lioness|Elsa', 'Kimba the White Lion|Kimba', 'Lion-O|Lion O', 'Sarabi', 'Kiara', 'Kion', 'Nemean Lion'],
      rare: ['Christian the Lion|Christian', 'Kovu', 'Zira', 'Clarence the Cross-Eyed Lion|Clarence', 'King Moonracer', 'Lippy the Lion|Lippy'],
      deepcut: ['Lambert the Sheepish Lion|Lambert', 'Theo (Between the Lions)|Theo', 'Cleo (Between the Lions)|Cleo', 'Lionel (Between the Lions)|Lionel', 'Leona (Between the Lions)|Leona'],
      krillion: ['Snagglepuss#Technically a mountain lion — just like a certain mascot.'],
    }),
    q('Name a school that is (or ever was) in the Big Ten', {
      plankton: ['Ohio State|OSU|The Ohio State University|tOSU', 'Michigan|University of Michigan|UMich'],
      tooclever: ['Penn State#Bold. Correct, but bold.'],
      schooler: ['Michigan State|MSU', 'Iowa|University of Iowa', 'Wisconsin|University of Wisconsin', 'Nebraska|University of Nebraska', 'Rutgers', 'Maryland|University of Maryland|UMD', 'Indiana|Indiana University|IU', 'Purdue'],
      rare: ['Illinois|University of Illinois|UIUC', 'Minnesota|University of Minnesota', 'Northwestern', 'USC|Southern California|University of Southern California'],
      deepcut: ['Oregon|University of Oregon', 'UCLA', 'Washington|University of Washington|UDub'],
      krillion: ['University of Chicago|Chicago#A founding member. Left the conference in 1946.'],
    }),
    q('Name a building on the University Park campus', {
      plankton: ['Old Main', 'Beaver Stadium', 'HUB-Robeson Center|HUB|The HUB|Hetzel Union Building', 'Pattee Library|Pattee', 'Bryce Jordan Center|BJC'],
      schooler: ['Paterno Library', 'Willard Building|Willard', 'Thomas Building', 'Forum Building|Forum|The Forum', 'Rec Hall|Recreation Building', 'Eisenhower Auditorium', 'Sparks Building|Sparks', 'Osmond Laboratory|Osmond Lab|Osmond', 'Business Building', 'Pegula Ice Arena|Pegula', 'Berkey Creamery|Creamery|Food Science Building', 'Boucke Building|Boucke', 'Nittany Lion Inn', 'Westgate Building|Westgate|IST Building'],
      rare: ['Burrowes Building|Burrowes', 'Kern Building|Kern', 'Hammond Building|Hammond', 'Sackett Building|Sackett', 'Deike Building|Deike', 'Walker Building', 'Leonhard Building|Leonhard', 'Chambers Building|Chambers', 'Ritenour Building|Ritenour', 'Schwab Auditorium|Schwab', 'Mueller Laboratory|Mueller Lab|Mueller', 'Steidle Building|Steidle', 'Pasquerilla Spiritual Center|Pasquerilla', 'Palmer Museum of Art|Palmer Museum', 'Davey Laboratory|Davey Lab', 'Chemistry Building', 'Life Sciences Building', 'Eisenhower Chapel', 'The Penn Stater|Penn Stater|Penn Stater Hotel', 'Henderson Building', 'Keller Building', 'Lewis Katz Building|Katz Building'],
      deepcut: ['Wartik Laboratory|Wartik Lab|Wartik', 'Rider Building', 'Carnegie Building', 'Hosler Building|Hosler', 'Reber Building|Reber', 'Ferguson Building', 'Tyson Building', 'Shields Building', 'Rackley Building|Rackley', 'Patterson Building', 'Oswald Tower', 'Electrical Engineering East|EE East', 'Agricultural Sciences and Industries Building|ASI Building|ASI', 'Whitmore Laboratory|Whitmore Lab|Whitmore', 'Stuckeman Family Building|Stuckeman', 'Borland Laboratory|Borland', 'Mateer Building|Mateer', 'Frear Building|Frear'],
      krillion: ['Old Botany Building|Old Botany#The oldest academic building still standing on campus.'],
    }),
    q('Name a Berkey Creamery ice cream flavor', {
      plankton: ['Peachy Paterno', 'Death by Chocolate', 'Vanilla', 'Chocolate', 'Cookies and Cream|Cookies n Cream|Cookies \'n Cream'],
      schooler: ['Bittersweet Mint', 'Alumni Swirl', 'Mint Chocolate Chip|Mint Chip', 'Butter Pecan', 'Strawberry', 'Monkey Business', 'Chocolate Chip Cookie Dough|Cookie Dough', 'Coffee'],
      rare: ['WPSU Coffee Break|Coffee Break', 'Lion Tracks', 'Mint Nittany', 'Keeney Beany Chocolate|Keeney Beany'],
      deepcut: ['Arboretum Breeze', 'Raspberry Fudge Torte', 'Golden Chocolate Pecan', 'Coffee Mocha Fudge'],
      krillion: ['Cherry Quist#A Creamery original most people walk right past.'],
    }),
    q('Name a Penn State football player who went on to play in the NFL', {
      plankton: ['Saquon Barkley|Saquon|Barkley', 'Micah Parsons|Parsons', 'Franco Harris'],
      schooler: ['LaVar Arrington|Arrington', 'Jack Ham', 'Lenny Moore', 'Kerry Collins', 'Allen Robinson', 'Chris Godwin|Godwin', 'Pat Freiermuth|Freiermuth', 'Jahan Dotson|Dotson', 'Abdul Carter', 'Tyler Warren', 'Trace McSorley|McSorley'],
      rare: ['Mike Munchak|Munchak', 'Larry Johnson', 'Ki-Jana Carter|Kijana Carter', 'Courtney Brown', 'Paul Posluszny|Posluszny|Poz', 'Sean Lee', 'NaVorro Bowman|Navorro Bowman', 'Tamba Hali', 'Michael Robinson', 'Mike Gesicki|Gesicki', 'Joey Porter Jr.|Joey Porter Jr', 'Olu Fashanu|Fashanu', 'John Cappelletti|Cappelletti', 'Curt Warner', 'Matt Millen|Millen', 'Shane Conlan|Conlan', 'Todd Blackledge|Blackledge', 'Robbie Gould', 'Jaquan Brisker|Brisker', 'Odafe Oweh|Jayson Oweh|Oweh', 'DaeSean Hamilton', 'Chop Robinson', 'Christian Hackenberg|Hackenberg', 'Curtis Enis', 'Lydell Mitchell', 'Blair Thomas', 'Miles Sanders'],
      deepcut: ['Dave Robinson', 'Rosey Grier', 'Mike Reid', 'Ted Kwalick', 'Kyle Brady', 'O.J. McDuffie|OJ McDuffie', 'Bobby Engram', 'D.J. Dozier|DJ Dozier', 'Dan Connor', 'Jared Odrick', 'Aaron Maybin', 'Devon Still', 'Adrian Amos', 'Marcus Allen', 'Amani Oruwariye', 'Yetur Gross-Matos|Gross-Matos', 'KJ Hamler|K.J. Hamler', 'Jesse James', 'Gerald Hodges', 'Michael Mauti|Mike Mauti', 'Will Fries', 'Rasheed Walker', 'Juwan Johnson', 'Nick Scott', 'Grant Haley', 'Jordan Lucas', 'Ryan Bates', 'Kalen King'],
      krillion: ['Wally Triplett#The first Black draftee to play in the NFL.'],
    }),
    q('Name a word that rhymes with "State"', {
      plankton: ['Great', 'Late', 'Date', 'Eight', 'Gate', 'Plate', 'Wait', 'Weight', 'Fate', 'Mate'],
      schooler: ['Rate', 'Crate', 'Skate', 'Straight', 'Freight', 'Bait', 'Hate', 'Kate', 'Slate', 'Grate', 'Trait', 'Strait', 'Debate', 'Create', 'Relate', 'Locate', 'Update', 'Estate', 'Roommate', 'Classmate', 'Checkmate'],
      rare: ['Inflate', 'Rotate', 'Donate', 'Translate', 'Dictate', 'Elevate', 'Celebrate', 'Graduate', 'Dominate', 'Hesitate', 'Educate', 'Activate', 'Calculate', 'Communicate', 'Concentrate', 'Decorate', 'Delegate', 'Eliminate', 'Illustrate', 'Operate', 'Separate', 'Tolerate', 'Vibrate', 'Abate', 'Await', 'Playmate', 'Cheapskate', 'Ornate', 'Sedate', 'Innate', 'Irate', 'Ingrate', 'Equate', 'Berate', 'Narrate', 'Negate', 'Placate', 'Deflate', 'Motivate', 'Navigate', 'Regulate', 'Exaggerate', 'Appreciate'],
      deepcut: ['Pate', 'Spate', 'Prate', 'Sate', 'Gait', 'Mandate', 'Primate', 'Magnate', 'Inmate', 'Lightweight', 'Heavyweight', 'Paperweight', 'Overweight', 'Underweight', 'Nate', 'Tate', 'First-rate', 'Watergate', 'Conflate', 'Collate', 'Prorate'],
      krillion: ['Interstate#Hey, I-99 counts.'],
    }),
    q('Name a town near State College', {
      plankton: ['Bellefonte', 'Boalsburg', 'Altoona'],
      schooler: ['Lemont', 'Pine Grove Mills', 'Centre Hall', 'Pleasant Gap', 'Port Matilda', 'Philipsburg', 'Tyrone', 'Lock Haven', 'Huntingdon'],
      rare: ['Milesburg', 'Howard', 'Spring Mills', 'Millheim', 'Lewistown', 'Julian', 'Unionville', 'Houserville', 'Park Forest|Park Forest Village', 'Snow Shoe', 'Clearfield', 'Williamsport', 'Ferguson Township', 'Patton Township', 'College Township', 'Harris Township'],
      deepcut: ['Aaronsburg', 'Rebersburg', 'Potters Mills', 'Linden Hall', 'Madisonburg', 'Woodward', 'Coburn', 'Warriors Mark', 'Spruce Creek', 'Oak Hall', 'Hublersburg', 'Zion', 'Pine Hall'],
      krillion: ['Stormstown'],
    }),
  ),
  day(
    q('Name something with "Nittany" in its name', {
      plankton: ['Nittany Lion|Nittany Lions', 'Mount Nittany|Mt Nittany|Mt. Nittany', 'Nittany Mall'],
      schooler: ['Nittany Valley', 'Nittany Lion Inn', 'Nittany Lion Shrine|Lion Shrine', 'Nittanyville', 'Mount Nittany Medical Center|Mount Nittany Health', 'Nittany Avenue|Nittany Ave'],
      rare: ['Nittany Apartments', 'Mount Nittany Middle School', 'Nittany Lion Club', 'Mount Nittany Conservancy', 'Nittany Lion Softball Park'],
      deepcut: ['Nittany Lion Wrestling Club', 'Mount Nittany Elementary School|Mount Nittany Elementary'],
      krillion: ['Mount Nittany Vineyard|Mount Nittany Winery|Mount Nittany Vineyard and Winery#Wine from the mountain\'s own backyard.'],
    }),
    q('Name a Penn State football head coach (any era, interim counts)', {
      plankton: ['Joe Paterno|Paterno|JoePa', 'James Franklin|Franklin'],
      schooler: ['Bill O\'Brien|OBrien|O\'Brien', 'Matt Campbell|Campbell'],
      rare: ['Rip Engle|Engle', 'Tom Bradley|Bradley', 'Terry Smith'],
      deepcut: ['Bob Higgins|Higgins', 'Hugo Bezdek|Bezdek', 'Dick Harlow|Harlow', 'Joe Bedenk|Bedenk', 'Bill Hollenback|Hollenback', 'Pop Golden'],
      krillion: ['George Hoskins|Hoskins#Penn State\'s first football coach, back in 1892.'],
    }),
    q('Name another college or university in Pennsylvania', {
      plankton: ['Pitt|University of Pittsburgh', 'Penn|UPenn|University of Pennsylvania', 'Temple', 'Villanova', 'Drexel', 'Carnegie Mellon|CMU'],
      tooclever: ['Penn State#Nice try.'],
      schooler: ['Lehigh', 'Bucknell', 'Duquesne', 'Swarthmore', 'Lafayette', 'West Chester', 'IUP|Indiana University of Pennsylvania', 'Saint Joseph\'s|St. Joseph\'s|St Joes|Saint Joes', 'La Salle', 'Bloomsburg', 'Shippensburg', 'Slippery Rock', 'Gettysburg College|Gettysburg', 'Dickinson College|Dickinson'],
      rare: ['Haverford', 'Bryn Mawr', 'Franklin and Marshall|F&M|Franklin & Marshall', 'Juniata', 'Susquehanna', 'Lock Haven University|Lock Haven', 'Millersville', 'Kutztown', 'East Stroudsburg', 'Robert Morris', 'University of Scranton|Scranton', 'Allegheny College|Allegheny', 'Elizabethtown|Etown', 'Messiah', 'Ursinus', 'Muhlenberg', 'Moravian', 'Lebanon Valley', 'York College', 'Widener', 'Wilkes University|Wilkes', 'King\'s College|Kings College', 'Marywood', 'Saint Vincent', 'Washington & Jefferson|W&J|Washington and Jefferson', 'Grove City', 'Mercyhurst', 'Gannon', 'Edinboro', 'Clarion', 'Penn West|PennWest|Cal U|California University of Pennsylvania', 'Penn College|Pennsylvania College of Technology'],
      deepcut: ['Lycoming', 'Albright', 'Alvernia', 'Cedar Crest', 'DeSales', 'Gwynedd Mercy', 'Holy Family', 'Immaculata', 'Keystone College', 'Lackawanna', 'Lincoln University', 'Mount Aloysius', 'Saint Francis University|St. Francis', 'Seton Hill', 'Chatham', 'Carlow', 'Point Park', 'Waynesburg', 'Geneva', 'Thiel', 'Misericordia', 'Arcadia'],
      krillion: ['Cheyney University|Cheyney#Founded 1837 — America\'s oldest HBCU.'],
    }),
    q('Name a Penn State varsity sport', {
      plankton: ['Football', 'Basketball', 'Wrestling'],
      schooler: ['Volleyball', 'Ice Hockey|Hockey', 'Soccer', 'Baseball', 'Lacrosse', 'Softball', 'Track and Field|Track', 'Gymnastics', 'Swimming|Swimming and Diving|Swim'],
      rare: ['Field Hockey', 'Tennis', 'Golf', 'Cross Country|XC'],
      deepcut: ['Diving'],
      krillion: ['Fencing#Quietly one of Penn State\'s most decorated programs.'],
    }),
    q('Name a Penn State tradition or yearly event', {
      plankton: ['THON|Dance Marathon|IFC/Panhellenic Dance Marathon', 'White Out|Whiteout'],
      schooler: ['Homecoming', 'Blue-White Game|Blue White Game|Blue White', 'State Patty\'s Day|State Pattys|State Patties', 'Tailgating|Tailgate', 'We Are chant|We Are|We Are Penn State', 'Lion Shrine photo|Picture with the Lion Shrine'],
      rare: ['Arts Fest|Central Pennsylvania Festival of the Arts|Arts Festival', 'Nittanyville|Paternoville', 'Movin\' On|Movin On', 'Zombie Nation', 'Fight On State', 'LateNight Penn State|Late Night Penn State|LateNight'],
      deepcut: ['Hail to the Lions', 'Penn State Alma Mater|Alma Mater', 'Drum major flip|Drum major backflip|The flip'],
      krillion: ['Phi Psi 500#A long-gone downtown charity race.'],
    }),
    q('Name something white (it\'s a White Out, after all)', {
      plankton: ['Snow', 'Milk', 'Clouds|Cloud', 'Paper', 'Rice', 'Teeth|Tooth'],
      tooclever: ['Wite-Out|Whiteout correction fluid|Correction fluid#Right sound, wrong White Out.', 'White rhino|White rhinoceros#Mostly gray, honestly.'],
      schooler: ['Salt', 'Sugar', 'Polar Bear', 'Swan', 'Egg|Eggs', 'Cotton', 'Marshmallow', 'Chalk', 'Flour', 'Ghost', 'Pearl', 'Ivory', 'Bone', 'Snowman', 'Wedding dress', 'White House', 'Lab coat', 'Toilet paper', 'Vanilla ice cream', 'Mayonnaise|Mayo', 'Whipped cream', 'Coconut', 'Daisy', 'Moon', 'Baby powder', 'Tofu', 'Cauliflower', 'Onion', 'Garlic', 'Yogurt', 'Cream', 'Glue', 'Golf ball', 'Baseball', 'Volleyball', 'Envelope', 'Bedsheet|Sheet|Sheets', 'Paint', 'Napkin', 'Tissue|Kleenex', 'Q-tip|Cotton swab', 'Seagull', 'Dove', 'Lily', 'Bunny|White rabbit', 'Sheep|Lamb'],
      rare: ['Arctic fox', 'Snowy owl', 'Beluga|Beluga whale', 'Albino', 'Quartz', 'Marble', 'Porcelain', 'Styrofoam', 'Stormtrooper', 'Mozzarella', 'Feta', 'Daikon', 'Parsnip', 'Egg white', 'Samoyed', 'Great Pyrenees', 'Bichon Frise', 'Westie|West Highland Terrier', 'Arctic hare', 'Mountain goat', 'Chef\'s hat|Chef hat', 'Wedding cake', 'White tiger', 'Snow leopard', 'White chocolate', 'Toothpaste', 'Sour cream', 'Cottage cheese'],
      deepcut: ['Ermine', 'Kermode bear|Spirit bear', 'Gardenia', 'Edelweiss', 'Gypsum', 'Alabaster', 'Kaolin', 'Talc', 'Titanium dioxide'],
      krillion: ['Moby Dick#A White Out, but at sea.'],
    }),
    q('Name a species of wild cat', {
      plankton: ['Lion', 'Tiger', 'Cheetah', 'Leopard', 'Jaguar'],
      schooler: ['Mountain Lion|Cougar|Puma|Panther|Catamount#Hey — that\'s us.', 'Lynx', 'Bobcat', 'Snow Leopard', 'Ocelot'],
      rare: ['Clouded Leopard', 'Serval', 'Caracal', 'Canada Lynx', 'Eurasian Lynx', 'Iberian Lynx', 'Sand Cat', 'Fishing Cat', 'Wildcat|European Wildcat|African Wildcat', 'Jaguarundi', 'Margay'],
      deepcut: ['Pallas\'s Cat|Pallas Cat|Manul', 'Black-footed Cat', 'Rusty-spotted Cat', 'Flat-headed Cat', 'Marbled Cat', 'Andean Mountain Cat', 'Oncilla', 'Geoffroy\'s Cat|Geoffroys Cat', 'Asian Golden Cat', 'African Golden Cat', 'Bay Cat', 'Leopard Cat', 'Jungle Cat', 'Chinese Mountain Cat', 'Pampas Cat'],
      krillion: ['Kodkod|Guina#The smallest wild cat in the Americas.'],
    }),
  ),
  day(
    q('Name a major or degree program offered at Penn State', {
      plankton: ['Mechanical Engineering|MechE', 'Finance', 'Psychology|Psych', 'Computer Science|CompSci|CMPSC', 'Nursing', 'Biology|Bio'],
      tooclever: ['Turfgrass Science|Turfgrass#Yes, it\'s real. Everyone knows it\'s real.'],
      schooler: ['Supply Chain Management|Supply Chain|SCM', 'Meteorology|Meteorology and Atmospheric Science|Meteo', 'Accounting', 'Marketing', 'Economics|Econ', 'Kinesiology|Kines', 'Journalism', 'Information Sciences and Technology|IST', 'Management', 'Civil Engineering', 'Electrical Engineering', 'Aerospace Engineering', 'Chemical Engineering', 'Industrial Engineering', 'Biomedical Engineering', 'Political Science|Poli Sci', 'Criminology', 'Communication Arts and Sciences|CAS', 'Advertising', 'Public Relations|PR', 'Film Production|Film', 'History', 'English', 'Mathematics|Math', 'Chemistry', 'Physics', 'Architecture', 'Data Sciences|Data Science', 'Security and Risk Analysis|SRA', 'Statistics', 'Philosophy', 'Sociology', 'Elementary Education|Education', 'Hospitality Management|HRIM|Hotel Restaurant and Institutional Management', 'Nutritional Sciences|Nutrition', 'Human Development and Family Studies|HDFS', 'Telecommunications|Telecom', 'Graphic Design', 'Music', 'Theatre|Theater', 'Art History', 'Animal Science', 'Food Science', 'Agribusiness Management|Agribusiness', 'Geography', 'Geosciences', 'Astronomy and Astrophysics|Astronomy', 'Biochemistry and Molecular Biology|BMB|Biochemistry', 'Neuroscience', 'Health Policy and Administration|HPA', 'Communication Sciences and Disorders', 'Management Information Systems|MIS', 'Anthropology', 'Spanish', 'French', 'German', 'Architectural Engineering', 'Athletic Training'],
      rare: ['Petroleum and Natural Gas Engineering|PNG|Petroleum Engineering', 'Mining Engineering', 'Energy Engineering', 'Labor and Employment Relations|LER', 'Forensic Science', 'Wildlife and Fisheries Science', 'Forest Ecosystem Management|Forestry', 'Landscape Architecture', 'Nuclear Engineering', 'Actuarial Science', 'Risk Management', 'Real Estate', 'Veterinary and Biomedical Sciences|VBS', 'Recreation, Park and Tourism Management|RPTM', 'Rehabilitation and Human Services|RHS', 'Environmental Resource Management|ERM', 'Immunology and Infectious Disease', 'Biotechnology', 'Plant Sciences', 'Materials Science and Engineering|Materials Science', 'Energy Business and Finance', 'Corporate Innovation and Entrepreneurship', 'Religious Studies', 'African American Studies'],
      deepcut: ['Community, Environment, and Development|Community Environment and Development|CED', 'Environmental Systems Engineering', 'Classics and Ancient Mediterranean Studies|Classics'],
      krillion: ['Biobehavioral Health|BBH#A Penn State signature program.'],
    }),
    q('Name a Big Ten team nickname or mascot', {
      plankton: ['Buckeyes', 'Wolverines', 'Nittany Lions|Nittany Lion'],
      schooler: ['Spartans', 'Hawkeyes', 'Badgers', 'Cornhuskers|Huskers', 'Hoosiers', 'Boilermakers', 'Fighting Illini|Illini', 'Golden Gophers|Gophers', 'Wildcats', 'Terrapins|Terps', 'Scarlet Knights', 'Trojans', 'Ducks', 'Bruins', 'Huskies'],
      rare: ['Sparty', 'Brutus Buckeye|Brutus', 'Bucky Badger|Bucky', 'Herky the Hawk|Herky', 'Goldy Gopher|Goldy', 'Testudo', 'Purdue Pete', 'Traveler', 'The Duck|Puddles', 'Joe Bruin', 'Herbie Husker|Herbie', 'Scarlet Knight'],
      deepcut: ['Willie the Wildcat|Willie', 'Lil\' Red|Lil Red', 'Harry the Husky', 'Dubs', 'Boilermaker Special'],
      krillion: ['Maroons|Chicago Maroons#The University of Chicago — Big Ten until 1946.'],
    }),
    q('Name a Penn State quarterback (any era)', {
      plankton: ['Drew Allar|Allar', 'Trace McSorley|McSorley', 'Sean Clifford|Clifford'],
      schooler: ['Christian Hackenberg|Hackenberg', 'Kerry Collins', 'Todd Blackledge|Blackledge', 'Michael Robinson', 'Matt McGloin|McGloin', 'Daryll Clark'],
      rare: ['Zack Mills', 'Anthony Morelli|Morelli', 'Tony Sacca|Sacca', 'Chuck Fusina|Fusina', 'Beau Pribula|Pribula', 'Ethan Grunkemeyer|Grunkemeyer', 'Rob Bolden|Bolden', 'Wally Richardson', 'Rashard Casey'],
      deepcut: ['John Shaffer|Shaffer', 'Chuck Burkhart|Burkhart', 'Milt Plum', 'John Hufnagel|Hufnagel', 'Tom Shuman|Shuman'],
      krillion: ['Richie Lucas#"Riverboat Richie" — runner-up for the 1959 Heisman.'],
    }),
    q('Name a street or road in State College or on campus', {
      plankton: ['College Avenue|College Ave', 'Beaver Avenue|Beaver Ave', 'Allen Street|Allen St'],
      schooler: ['Atherton Street|Atherton St|Atherton', 'Pugh Street|Pugh St', 'Garner Street|Garner St', 'Calder Way', 'Curtin Road|Curtin Rd', 'Pollock Road|Pollock Rd', 'Park Avenue|Park Ave', 'Burrowes Street|Burrowes Road|Burrowes St', 'East College Avenue|East College', 'West College Avenue|West College'],
      rare: ['Locust Lane', 'Fraser Street|Fraser St', 'Hiester Street|Hiester St', 'Shortlidge Road|Shortlidge Rd', 'Bigler Road|Bigler Rd', 'University Drive|University Dr', 'Hamilton Avenue|Hamilton Ave', 'Foster Avenue|Foster Ave', 'Nittany Avenue|Nittany Ave', 'Prospect Avenue|Prospect Ave', 'Westerly Parkway', 'Porter Road|Porter Rd', 'Fox Hollow Road|Fox Hollow'],
      deepcut: ['Gill Street|Gill St', 'High Street|High St', 'Highland Avenue|Highland Ave', 'Pugh Street Parking Deck|Pugh Deck'],
      krillion: ['Sowers Street|Sowers St'],
    }),
    q('Name something you\'d find at a Penn State tailgate', {
      plankton: ['Beer', 'Burgers|Hamburgers|Burger', 'Hot Dogs|Hot Dog', 'Grill', 'Cornhole'],
      schooler: ['Chips', 'Cooler', 'Tent', 'Chairs|Lawn chairs|Folding chairs|Chair', 'Wings|Chicken wings', 'Brats|Bratwurst', 'Beer pong', 'Football', 'Music|Speaker', 'Flags|Flag', 'Chili', 'Pizza', 'Pretzels', 'Soda', 'Water', 'Ice', 'Sandwiches', 'RV|Motorhome', 'Truck|Pickup truck', 'Table|Folding table', 'Generator', 'TV|Television', 'Ketchup', 'Mustard', 'Jello shots', 'Pulled pork', 'Coffee', 'Hot chocolate', 'Blankets|Blanket', 'Face paint', 'Jersey|Jerseys', 'Radio', 'Fans', 'Friends', 'Family', 'Porta potty|Port-a-potty|Portable toilet', 'Trash bags', 'Ladder ball', 'Smoker', 'Charcoal', 'Propane', 'Ribs', 'Steak', 'Chicken', 'Nachos', 'Salsa', 'Cookies', 'Brownies', 'Wine', 'Hard seltzer|Seltzer', 'Yuengling', 'Lemonade', 'Hoagies|Hoagie', 'Meatballs', 'Mac and cheese', 'Dogs|Dog'],
      rare: ['Pierogies|Pierogi', 'Kielbasa', 'Buffalo chicken dip', 'Crock-Pot|Slow cooker|Crockpot', 'Bloody Mary', 'Mimosas|Mimosa', 'Whoopie pies|Whoopie pie', 'Tastykakes|Tastykake'],
      deepcut: ['Haluski', 'Birch beer', 'Scrapple', 'Chipped ham'],
      krillion: ['Lebanon bologna#Peak Central PA tailgate energy.'],
    }),
    q('Name a letter of the Greek alphabet', {
      plankton: ['Alpha', 'Omega', 'Delta', 'Sigma', 'Pi'],
      schooler: ['Beta', 'Gamma', 'Theta', 'Kappa', 'Lambda', 'Phi'],
      rare: ['Epsilon', 'Zeta', 'Tau', 'Chi', 'Psi', 'Rho', 'Mu'],
      deepcut: ['Iota', 'Nu', 'Eta', 'Upsilon', 'Omicron'],
      krillion: ['Xi#Two letters, maximum points.'],
    }),
    q('Name an official Pennsylvania state symbol', {
      plankton: ['White-tailed deer|Whitetail deer|Deer', 'Ruffed grouse|Grouse', 'Mountain laurel', 'Eastern hemlock|Hemlock', 'Brook trout|Trout'],
      schooler: ['Great Dane', 'Firefly|Pennsylvania firefly|Lightning bug', 'Milk', 'Chocolate chip cookie'],
      rare: ['Trilobite|Phacops rana', 'Slinky', 'Eastern hellbender|Hellbender'],
      deepcut: ['"Pennsylvania" (state song)|Pennsylvania state song|State song'],
      krillion: ['Penngift crownvetch|Crownvetch#The official state beautification and conservation plant.'],
    }),
  ),
  day(
    q('Name a Penn State campus other than University Park', {
      plankton: ['Altoona', 'Behrend|Erie|Penn State Erie|Penn State Behrend', 'Harrisburg', 'Abington'],
      tooclever: ['World Campus#Technically correct. The best kind of correct.'],
      schooler: ['Berks', 'Brandywine', 'Lehigh Valley', 'Hershey|College of Medicine|Hershey Medical Center', 'Scranton|Worthington Scranton', 'York', 'Beaver'],
      rare: ['Mont Alto', 'Schuylkill', 'Hazleton', 'Greater Allegheny|McKeesport', 'New Kensington|New Ken', 'DuBois|Du Bois', 'Fayette|Eberly', 'Wilkes-Barre|Wilkes Barre', 'Shenango'],
      deepcut: ['Great Valley', 'Dickinson Law|Carlisle', 'Penn State Law'],
      krillion: ['Pennsylvania College of Technology|Penn College|Williamsport#A Penn State affiliate in Williamsport.'],
    }),
    q('Name a Penn State wrestler who won an NCAA individual title', {
      plankton: ['David Taylor', 'Bo Nickal|Nickal', 'Carter Starocci|Starocci'],
      schooler: ['Zain Retherford|Retherford|Zain', 'Aaron Brooks', 'Ed Ruth', 'Jason Nolf|Nolf', 'Roman Bravo-Young|RBY|Bravo-Young'],
      rare: ['Mark Hall', 'Vincenzo Joseph|Vinny Joseph|Vincenzo', 'Nick Lee', 'Quentin Wright', 'Max Dean', 'Greg Kerkvliet|Kerkvliet', 'Mitchell Mesenbrink|Mesenbrink', 'Levi Haines', 'Luke Lilledahl|Lilledahl'],
      deepcut: ['Frank Molinaro|Molinaro', 'Nico Megaludis|Megaludis', 'Jeff Prescott'],
      krillion: ['Kerry McCoy#A two-time champ in the 1990s, long before the dynasty.'],
    }),
    q('Name something that\'s blue and white', {
      plankton: ['Penn State', 'Sky|The sky', 'Dallas Cowboys|Cowboys', 'Greek flag|Greece|Flag of Greece', 'Israeli flag|Israel|Flag of Israel'],
      schooler: ['Indianapolis Colts|Colts', 'Toronto Maple Leafs|Maple Leafs', 'Finnish flag|Finland', 'Argentina|Argentine flag', 'Duke', 'Kentucky', 'Villanova', 'BYU', 'North Carolina|UNC|Tar Heels', 'Los Angeles Dodgers|Dodgers', 'New York Yankees|Yankees', 'Blue Band|Penn State Blue Band', 'Smurfs|Smurf', 'Ford logo|Ford', 'BMW logo|BMW', 'Facebook logo|Facebook', 'Twitter bird|Twitter', 'Scottish flag|Scotland|Saltire', 'Blue and white china|Blue willow|Willow pattern', 'Manchester City|Man City', 'Chelsea', 'Tottenham|Spurs', 'Clouds and sky', 'Police car', 'Blue jay', 'Hanukkah|Chanukah'],
      rare: ['Delft pottery|Delftware|Delft blue|Delft', 'Honduras', 'Guatemala', 'El Salvador', 'Nicaragua', 'Somalia', 'Uruguay', 'United Nations flag|UN flag|United Nations', 'Quebec flag|Quebec', 'Wedgwood|Jasperware', 'Blue Moon'],
      deepcut: ['Micronesia', 'Detroit Lions'],
      krillion: ['Bavarian flag|Bavaria#Oktoberfest\'s diamonds are blue and white too.'],
    }),
    q('Name a word that commonly follows "Happy"', {
      plankton: ['Birthday', 'Hour', 'Valley|Happy Valley', 'Meal|Happy Meal'],
      schooler: ['Feet', 'Days', 'Gilmore', 'Place', 'Camper', 'Ending', 'Holidays', 'New Year', 'Thanksgiving', 'Face', 'Go Lucky|Go-Lucky', 'Dance', 'Thoughts', 'Tears', 'Couple', 'Anniversary', 'Easter', 'Halloween', 'Hanukkah', 'Mother\'s Day|Mothers Day', 'Father\'s Day|Fathers Day', 'Fourth of July|Fourth', 'Friday', 'Monday', 'Wife', 'Hunting', 'Medium', 'Accident', 'Trails', 'Together'],
      rare: ['Tree Friends', 'Death Day', 'Madison', 'Mondays', 'Hippo', 'Hardcore'],
      deepcut: ['Jack', 'Talk', 'Days Are Here Again'],
      krillion: ['Wanderer#Val-deri, val-dera.'],
    }),
    q('Name something in a typical dorm room', {
      plankton: ['Bed', 'Desk', 'Mini fridge|Fridge|Minifridge|Refrigerator', 'Microwave', 'Chair|Desk chair'],
      tooclever: ['Candles|Candle#Banned in the dorms, but sure.'],
      schooler: ['Lamp', 'Closet', 'Dresser', 'Posters|Poster', 'Laptop', 'TV|Television', 'Rug', 'Fan', 'Mirror', 'Futon', 'Bunk bed|Bunk beds', 'Lofted bed|Loft', 'Roommate', 'Shower caddy', 'Tapestry', 'String lights|Fairy lights|LED lights|LED strip lights', 'Hamper|Laundry basket', 'Trash can', 'Keurig|Coffee maker', 'Pillow', 'Blanket|Comforter', 'Mattress', 'Mattress topper|Egg crate', 'Shoes', 'Clothes', 'Backpack', 'Textbooks|Books', 'Snacks', 'Ramen', 'Plants|Plant', 'Whiteboard', 'Bulletin board|Corkboard', 'Calendar', 'Power strip|Extension cord', 'Phone charger|Charger', 'Bluetooth speaker|Speaker', 'Headphones', 'Window', 'Alarm clock', 'Bean bag', 'Storage bins', 'Hangers', 'Towels|Towel', 'Shower shoes|Flip flops', 'Command strips|Command hooks'],
      rare: ['Smoke detector', 'Radiator', 'Door stopper|Doorstop', 'Milk crate', 'Air purifier', 'Humidifier', 'Dehumidifier', 'Febreze', 'Mini vacuum|Vacuum', 'Shoe rack', 'Over-the-door organizer', 'Earplugs', 'Sleep mask'],
      deepcut: ['Peephole', 'Thermostat', 'Ethernet cable|Ethernet port', 'Fire sprinkler|Sprinkler', 'Mattress pad'],
      krillion: ['Bed risers#Instant under-bed storage.'],
    }),
    q('Name a Penn State president (any era)', {
      plankton: ['Neeli Bendapudi|Bendapudi', 'Graham Spanier|Spanier'],
      schooler: ['Eric Barron|Barron', 'Rodney Erickson|Erickson', 'Bryce Jordan'],
      rare: ['Milton Eisenhower', 'Evan Pugh|Pugh', 'George Atherton', 'Joab Thomas'],
      deepcut: ['Edwin Sparks|Edwin Erle Sparks', 'Ralph Hetzel|Hetzel', 'Eric Walker', 'John Oswald|Oswald', 'John Martin Thomas|John Thomas', 'Thomas Burrowes', 'John Fraser', 'Joseph Shortlidge|Shortlidge'],
      krillion: ['James Calder|Calder#Calder Way carries his name.'],
    }),
    q('Name something measured in a weather forecast', {
      plankton: ['Temperature|Temp', 'Precipitation|Rain', 'Humidity', 'Wind speed|Wind', 'Snowfall|Snow'],
      schooler: ['Dew point', 'Air pressure|Barometric pressure|Pressure', 'UV index|UV', 'Visibility', 'Cloud cover|Clouds', 'Wind chill|Feels like', 'Heat index', 'Pollen count|Pollen', 'Air quality|AQI|Air quality index', 'Wind direction', 'Chance of rain|Precipitation chance|Probability of precipitation', 'High temperature|High', 'Low temperature|Low', 'Sunrise', 'Sunset', 'Rainfall'],
      rare: ['Wind gusts|Gusts', 'Relative humidity', 'Ozone', 'Snow depth', 'Ice accumulation|Ice', 'Thunderstorm chance|Storm chance'],
      deepcut: ['CAPE|Convective available potential energy', 'Lifted index', 'Wet-bulb temperature|Wet bulb', 'Cloud ceiling|Ceiling', 'Wind shear', 'Lapse rate', 'Solar radiation', 'Evapotranspiration', 'Precipitable water', 'Vorticity'],
      krillion: ['Wet-bulb globe temperature|WBGT#The heat-stress number athletic trainers watch.'],
    }),
  ),
  day(
    q('Name an academic college or school at Penn State', {
      plankton: ['Smeal College of Business|Smeal|Business', 'College of Engineering|Engineering', 'College of the Liberal Arts|Liberal Arts'],
      schooler: ['Bellisario College of Communications|Bellisario|Communications|Comm', 'Eberly College of Science|Eberly|Science', 'College of Information Sciences and Technology|IST', 'College of Education|Education', 'Nese College of Nursing|Nursing|College of Nursing'],
      rare: ['College of Earth and Mineral Sciences|Earth and Mineral Sciences|EMS', 'College of Health and Human Development|Health and Human Development|HHD', 'College of Agricultural Sciences|Agricultural Sciences|Ag Sciences', 'College of Arts and Architecture|Arts and Architecture', 'Schreyer Honors College|Schreyer|Honors College', 'College of Medicine|Med School|Penn State College of Medicine'],
      deepcut: ['Graduate School|Grad School', 'Penn State Law', 'Dickinson Law', 'Division of Undergraduate Studies|DUS', 'World Campus'],
      krillion: ['School of International Affairs|SIA'],
    }),
    q('Name a Penn State linebacker (it\'s Linebacker U, after all)', {
      plankton: ['LaVar Arrington|Arrington', 'Micah Parsons|Parsons', 'Jack Ham'],
      schooler: ['Paul Posluszny|Posluszny|Poz', 'Sean Lee', 'NaVorro Bowman|Navorro Bowman', 'Shane Conlan|Conlan', 'Matt Millen|Millen', 'Abdul Carter'],
      rare: ['Dan Connor', 'Brandon Short', 'Michael Mauti|Mike Mauti|Mauti', 'Dennis Onkotz|Onkotz', 'Greg Buttle|Buttle', 'Dave Robinson', 'Andre Collins', 'Gerald Hodges', 'Curtis Jacobs'],
      deepcut: ['Glenn Carson', 'Jason Cabinda|Cabinda', 'Koa Farmer', 'Cam Brown', 'Brandon Smith', 'Ellis Brooks', 'Kobe King', 'Dominic DeLuca|DeLuca', 'Lance Mehl', 'Scott Radecic', 'Brian Gelzheiser', 'Mike Hull', 'Nyeem Wartman-White', 'Jesse Luketa', 'Tim Shaw'],
      krillion: ['Ralph Baker#An early link in the Linebacker U chain, back in the \'60s.'],
    }),
    q('Name a word or name that starts with "Penn"', {
      plankton: ['Pennsylvania', 'Penny|Pennies', 'Penne', 'Pennant', 'Penn State'],
      schooler: ['Penniless', 'Pennywise', 'Penn Station', 'Penny loafers|Penny loafer', 'Penn and Teller|Penn & Teller', 'Penny Lane', 'Pennsylvania Avenue', 'Penny pincher', 'Penny stock', 'Pennsylvanian', 'Pennsylvania Dutch|Penn Dutch', 'Penny arcade', 'Penny candy', 'Penn|UPenn'],
      rare: ['Pennyworth|Alfred Pennyworth', 'Penn Badgley', 'Penny Hardaway', 'Penny Marshall', 'Penn Jillette', 'Penn Medicine', 'Penn tennis balls', 'Penny-farthing|Penny farthing', 'Pennywhistle|Penny whistle', 'Penney\'s|Penneys', 'Penne alla vodka'],
      deepcut: ['Penn Relays', 'Pennon', 'Pennate', 'Penn Yan', 'Penn Hills', 'Pennsauken'],
      krillion: ['Pennyroyal#It\'s a kind of mint. Now you know.'],
    }),
    q('Name a mountain, park, stream or natural spot near State College', {
      plankton: ['Mount Nittany|Mt Nittany'],
      schooler: ['Tussey Mountain|Tussey', 'Spring Creek', 'Penn\'s Cave|Penns Cave', 'Rothrock State Forest|Rothrock', 'Bald Eagle State Park', 'Black Moshannon State Park|Black Moshannon', 'Arboretum|Penn State Arboretum|The Arboretum', 'Sunset Park', 'Millbrook Marsh'],
      rare: ['Shaver\'s Creek|Shavers Creek', 'Stone Valley', 'Whipple Dam', 'Nittany Valley', 'Penns Valley', 'Bald Eagle Mountain|Bald Eagle Ridge', 'Lake Perez', 'Greenwood Furnace', 'Little Juniata River|Little J', 'Spruce Creek', 'Bear Meadows'],
      deepcut: ['Slab Cabin Run', 'Thickhead Mountain', 'Indian Caverns', 'Lincoln Caverns', 'Poe Valley', 'Seven Mountains'],
      krillion: ['Musser Gap#The trailhead locals use to sneak up Tussey.'],
    }),
    q('Name an animal you might spot on or around campus', {
      plankton: ['Squirrel|Squirrels', 'Deer', 'Bird|Birds', 'Rabbit|Bunny', 'Cow|Cows'],
      tooclever: ['Mountain lion|Cougar|Nittany Lion#Extinct in Pennsylvania since the 1800s — except the statue.'],
      schooler: ['Groundhog', 'Chipmunk', 'Robin', 'Cardinal', 'Blue jay', 'Crow', 'Pigeon', 'Skunk', 'Raccoon', 'Opossum|Possum', 'Fox', 'Turkey|Wild turkey', 'Hawk|Red-tailed hawk', 'Duck', 'Goose|Canada goose', 'Sheep', 'Horse|Horses', 'Pig|Pigs', 'Chicken', 'Bee|Bees|Honeybee', 'Dog', 'Cat', 'Mouse', 'Bat', 'Owl', 'Trout', 'Worm', 'Butterfly', 'Moth', 'Firefly', 'Spider', 'Ant', 'Mosquito', 'Snake', 'Frog', 'Toad', 'Woodpecker', 'Sparrow', 'Starling', 'Goldfinch', 'Black bear|Bear', 'Fish', 'Goat|Goats'],
      rare: ['Turkey vulture|Vulture', 'Great blue heron|Heron', 'Muskrat', 'Salamander', 'Garter snake', 'Mallard', 'Bald eagle', 'Peregrine falcon', 'Cooper\'s hawk|Coopers hawk', 'Mourning dove', 'Bluebird', 'Barn swallow', 'Chimney swift', 'Nuthatch', 'Chickadee', 'Titmouse|Tufted titmouse', 'Wren', 'Mockingbird', 'Catbird', 'Grackle', 'Red-winged blackbird', 'Brown trout', 'Coyote', 'Box turtle', 'Snapping turtle'],
      deepcut: ['Mink', 'Weasel', 'Shrew', 'Vole', 'Brown creeper'],
      krillion: ['Cedar waxwing#The masked songbird nobody looks up for.'],
    }),
    q('Name an instrument you\'d hear in a marching band', {
      plankton: ['Trumpet', 'Drums|Drum', 'Snare drum|Snare', 'Bass drum', 'Trombone', 'Tuba'],
      schooler: ['Sousaphone', 'Saxophone|Sax', 'Clarinet', 'Flute', 'Piccolo', 'Cymbals', 'Mellophone|Mello', 'Baritone', 'French horn|Horn', 'Tenor drums|Quads|Quints|Tenors', 'Xylophone', 'Euphonium'],
      rare: ['Glockenspiel|Bells', 'Marimba', 'Vibraphone', 'Timpani', 'Alto saxophone|Alto sax', 'Tenor saxophone|Tenor sax', 'Baritone saxophone|Bari sax', 'Bass clarinet', 'Flugelhorn', 'Cornet', 'Tambourine', 'Cowbell', 'Whistle'],
      deepcut: ['Bell lyre|Lyre', 'Bugle', 'Alto horn'],
      krillion: ['Contrabass bugle|Contra#Drum corps\' heaviest brass.'],
    }),
    q('Name a Big Ten football stadium (past or present)', {
      plankton: ['Beaver Stadium', 'Michigan Stadium|The Big House|Big House', 'Ohio Stadium|The Horseshoe|Horseshoe|The Shoe'],
      schooler: ['Kinnick Stadium|Kinnick', 'Camp Randall Stadium|Camp Randall', 'Spartan Stadium', 'Rose Bowl', 'Los Angeles Memorial Coliseum|LA Coliseum|The Coliseum|Coliseum', 'Autzen Stadium|Autzen'],
      rare: ['Memorial Stadium', 'Husky Stadium', 'Ross-Ade Stadium|Ross Ade', 'SHI Stadium|Rutgers Stadium', 'Huntington Bank Stadium|TCF Bank Stadium'],
      deepcut: ['SECU Stadium|Maryland Stadium|Byrd Stadium', 'Ryan Field', 'Martin Stadium'],
      krillion: ['Stagg Field#Home of the original Big Ten Chicago Maroons.'],
    }),
  ),
  day(
    q('Name a famous Penn State graduate who isn\'t an athlete', {
      plankton: ['Keegan-Michael Key|Keegan Michael Key|Keegan', 'Ty Burrell'],
      schooler: ['Jonathan Frakes|Frakes', 'Terry Pegula|Pegula', 'Donald Bellisario|Don Bellisario|Bellisario'],
      rare: ['Guion Bluford|Guy Bluford|Bluford', 'Valerie Plame|Plame', 'Joel Myers', 'Lara Spencer'],
      deepcut: ['Kenneth Frazier|Ken Frazier', 'Paul Weitz', 'William Schreyer|Bill Schreyer|Schreyer'],
      krillion: ['Paul Berg#Nobel Prize in Chemistry, 1980.'],
    }),
    q('Name a player from Penn State\'s 2024 Playoff team', {
      plankton: ['Abdul Carter', 'Drew Allar|Allar', 'Tyler Warren', 'Nicholas Singleton|Nick Singleton|Singleton'],
      schooler: ['Kaytron Allen', 'Dani Dennis-Sutton|Dennis-Sutton', 'Kevin Winston Jr.|Kevin Winston', 'Zakee Wheatley|Wheatley', 'Beau Pribula|Pribula', 'Omari Evans', 'Harrison Wallace III|Harrison Wallace', 'Julian Fleming'],
      rare: ['Olaivavega Ioane|Vega Ioane|Ioane', 'Drew Shelton', 'Nick Dawkins', 'Jaylen Reed', 'AJ Harris|A.J. Harris', 'Khalil Dinkins', 'Liam Clifford', 'Andrew Rappleyea|Rappleyea', 'Dominic DeLuca|DeLuca', 'Zane Durant', 'Coziah Izzard|Izzard', 'Hakeem Beamon'],
      deepcut: ['Luke Reynolds', 'Anthony Donkoh', 'Sal Wormley', 'Jalen Kimber', 'Kobe King', 'Tony Rojas'],
      krillion: ['Ryan Barker#The kicker always gets forgotten.'],
    }),
    q('Name a food or drink brand from Pennsylvania', {
      plankton: ['Hershey\'s|Hershey', 'Heinz', 'Tastykake|Tasty Kake|Tasty Baking', 'Wawa', 'Sheetz'],
      schooler: ['Utz', 'Herr\'s|Herrs', 'Yuengling', 'Snyder\'s of Hanover|Snyders|Snyder\'s', 'Martin\'s Potato Rolls|Martins|Martin\'s', 'Peeps|Just Born', 'Turkey Hill', 'Rita\'s|Ritas|Rita\'s Water Ice', 'Auntie Anne\'s|Auntie Annes', 'Primanti Bros|Primanti Brothers|Primantis', 'Mrs. T\'s Pierogies|Mrs Ts|Mrs. T\'s', 'Wise|Wise Potato Chips', 'Rolling Rock', 'Iron City', 'Reese\'s|Reeses', 'Twizzlers'],
      rare: ['Gertrude Hawk', 'Asher\'s Chocolates|Ashers', 'Boyer|Mallo Cup|Boyer Candy', 'Goldenberg\'s Peanut Chews|Peanut Chews', 'Stroehmann', 'Unique Pretzels', 'Tröegs|Troegs', 'Victory Brewing|Victory', 'Straub', 'Hatfield', 'Musselman\'s|Musselmans', 'Hanover Foods|Hanover', 'Eat\'n Park|Eat n Park|Smiley cookie'],
      deepcut: ['Zitner\'s|Zitners|Butter Krak', 'Kunzler', 'Lucky Leaf|Knouse Foods', 'Bachman', 'Gibble\'s|Gibbles', 'Dutch Gold Honey|Dutch Gold'],
      krillion: ['Middleswarth#Central PA\'s kettle-chip legend.'],
    }),
    q('Name a Penn State athletics venue (past or present)', {
      plankton: ['Beaver Stadium', 'Bryce Jordan Center|BJC'],
      schooler: ['Rec Hall|Recreation Building', 'Pegula Ice Arena|Pegula'],
      rare: ['Medlar Field|Medlar Field at Lubrano Park|Lubrano Park', 'Jeffrey Field', 'Holuba Hall', 'McCoy Natatorium|McCoy', 'Lasch Building|Lasch Football Building'],
      deepcut: ['Panzer Stadium', 'Beard Field|Nittany Lion Softball Park', 'White Building', 'Greenberg Indoor Sports Complex|Greenberg', 'Multi-Sport Facility', 'Ashenfelter Indoor Track|Ashenfelter', 'Penn State Golf Courses|Blue Course|White Course'],
      krillion: ['New Beaver Field#Its bleachers were moved to build Beaver Stadium.'],
    }),
    q('Name a road or highway you might take to get to State College', {
      plankton: ['I-80|Interstate 80|Route 80', 'I-99|Interstate 99|Route 99', 'US 322|Route 322|322'],
      schooler: ['Pennsylvania Turnpike|PA Turnpike|Turnpike|I-76', 'US 220|Route 220|220', 'Route 26|PA 26', 'Route 45|PA 45', 'Atherton Street|Atherton', 'Mount Nittany Expressway', 'Benner Pike|Route 150|PA 150', 'College Avenue|College Ave', 'University Drive', 'Park Avenue|Park Ave'],
      rare: ['I-81|Interstate 81', 'US 22|Route 22', 'Route 144|PA 144', 'Route 64|PA 64', 'Route 550|PA 550', 'US 15|Route 15'],
      deepcut: ['I-70|Interstate 70', 'Route 192|PA 192'],
      krillion: ['Seven Mountains#The 322 climb everyone dreads in winter.'],
    }),
    q('Name a word or phrase that starts with "Lion"', {
      plankton: ['Lion King|The Lion King', 'Lion\'s den|Lions den', 'Lion cub|Lion cubs', 'Lioness', 'Lion\'s share|Lions share'],
      schooler: ['Lionfish', 'Lion tamer', 'Lionheart', 'Lion dance', 'Lion\'s mane|Lions mane', 'Lionel', 'Lion Shrine', 'Lion Ambassadors', 'Lionsgate', 'Lion roar|Lion\'s roar', 'Lion\'s head|Lions head'],
      rare: ['Lion bar', 'Lion\'s Paw|Lions Paw', 'Lions Club', 'Lionhead rabbit|Lionhead', 'Lion Brand yarn|Lion Brand', 'Lion Air', 'Lion\'s mane jellyfish', 'Lion\'s mane mushroom'],
      deepcut: ['Lionized', 'Lion City|The Lion City', 'Lionesses'],
      krillion: ['Lionize#To treat someone like a celebrity.'],
    }),
    q('Name a winter activity in Happy Valley', {
      plankton: ['Sledding|Sled riding', 'Skiing', 'Snowball fight|Snowballs', 'Building a snowman|Snowman', 'Ice skating|Skating'],
      schooler: ['Snowboarding', 'Hockey|Ice hockey|Hockey game', 'Hot chocolate|Hot cocoa', 'Snow angels|Snow angel', 'Cross-country skiing', 'Skiing at Tussey|Tussey Mountain|Tussey', 'Ice fishing', 'Snowshoeing', 'THON', 'Basketball game|Basketball', 'Wrestling meet|Wrestling', 'Shoveling snow|Shoveling', 'Snow tubing|Tubing', 'Sleeping|Hibernating', 'Studying', 'Netflix|Binge watching|Watching movies', 'Bowling', 'Hiking', 'Christmas shopping|Holiday shopping', 'Snow fort|Igloo', 'Baking', 'Board games', 'Puzzles', 'Knitting'],
      rare: ['Ice climbing', 'Curling', 'Snowmobiling', 'Ice sculptures'],
      deepcut: ['Fat biking', 'Broomball'],
      krillion: ['First Night State College|First Night#Ice sculptures downtown every New Year\'s Eve.'],
    }),
  ),
  day(
    q('Name a type of engineering you can study at Penn State', {
      plankton: ['Mechanical Engineering|Mechanical|MechE', 'Civil Engineering|Civil', 'Electrical Engineering|Electrical', 'Aerospace Engineering|Aerospace'],
      schooler: ['Chemical Engineering|Chemical', 'Industrial Engineering|Industrial', 'Biomedical Engineering|Biomedical|BME', 'Computer Engineering|Computer', 'Architectural Engineering|Architectural', 'Nuclear Engineering|Nuclear', 'Software Engineering|Software', 'Environmental Engineering|Environmental'],
      rare: ['Petroleum and Natural Gas Engineering|Petroleum|PNG', 'Mining Engineering|Mining', 'Materials Science and Engineering|Materials', 'Biological Engineering|Agricultural and Biological Engineering', 'Engineering Science and Mechanics|Engineering Science|ESM', 'Energy Engineering|Energy'],
      deepcut: ['Acoustics|Acoustical Engineering', 'Plastics Engineering|Plastics'],
      krillion: ['Rail Transportation Engineering|Rail Engineering|Rail#Penn State Altoona\'s one-of-a-kind program.'],
    }),
    q('Name a Penn State running back', {
      plankton: ['Saquon Barkley|Saquon|Barkley'],
      schooler: ['Franco Harris', 'Nicholas Singleton|Nick Singleton|Singleton', 'Kaytron Allen', 'Miles Sanders', 'Larry Johnson', 'Ki-Jana Carter|Kijana Carter'],
      rare: ['Lenny Moore', 'Curt Warner', 'John Cappelletti|Cappelletti', 'Blair Thomas', 'Curtis Enis', 'Evan Royster|Royster', 'Tony Hunt', 'Silas Redd', 'Journey Brown', 'Noah Cain'],
      deepcut: ['D.J. Dozier|DJ Dozier', 'Lydell Mitchell', 'Bill Belton', 'Akeel Lynch', 'Austin Scott'],
      krillion: ['Charlie Pittman#Starting tailback on the undefeated \'68 and \'69 teams.'],
    }),
    q('Name a bowl game Penn State has played in', {
      plankton: ['Rose Bowl|Rose', 'Fiesta Bowl|Fiesta', 'Orange Bowl|Orange'],
      schooler: ['Cotton Bowl|Cotton', 'Peach Bowl|Peach', 'Sugar Bowl|Sugar', 'Citrus Bowl|Citrus', 'Outback Bowl|Outback'],
      rare: ['Alamo Bowl|Alamo', 'Gator Bowl|Gator', 'Pinstripe Bowl|Pinstripe', 'Capital One Bowl|Capital One', 'TaxSlayer Bowl|TaxSlayer', 'Holiday Bowl|Holiday'],
      deepcut: ['TicketCity Bowl|TicketCity', 'Blockbuster Bowl|Blockbuster'],
      krillion: ['Liberty Bowl|Liberty#The very first Liberty Bowl, 1959 — Penn State beat Alabama.'],
    }),
    q('Name a Penn State or State College news or media outlet', {
      plankton: ['The Daily Collegian|Daily Collegian|Collegian', 'Onward State'],
      schooler: ['WPSU', 'Centre Daily Times|CDT', 'The LION 90.7|WKPS|Lion 90.7', 'PSNtv|PSN TV'],
      rare: ['Valley Magazine', 'La Vie', 'StateCollege.com|State College dot com', 'Blue White Illustrated|BWI', 'Lions247', 'PennLive'],
      deepcut: ['Black Shoe Diaries', 'Penn State News|Penn State Today'],
      krillion: ['Froth#Penn State\'s old student humor magazine.'],
    }),
    q('Name a Penn State head coach in any sport besides football', {
      plankton: ['Cael Sanderson|Cael|Sanderson'],
      schooler: ['Russ Rose', 'Mike Rhoades|Rhoades', 'Guy Gadowsky|Gadowsky', 'Pat Chambers'],
      rare: ['Katie Schumacher-Cawley|Schumacher-Cawley', 'Carolyn Kieger|Kieger', 'Coquese Washington', 'Rene Portland', 'Jeff Tambroni|Tambroni', 'Rob Cooper'],
      deepcut: ['Charlene Morett', 'Erica Walsh', 'Lisa Bervinchak Love', 'Ed DeChellis|DeChellis', 'Jerry Dunn', 'Bruce Parkhill', 'Jeff Kampersal|Kampersal'],
      krillion: ['Emmanuil Kaidanov|Kaidanov#The fencing coach behind a dynasty.'],
    }),
    q('Name a sports team based in Pennsylvania (pro or minor league)', {
      plankton: ['Steelers|Pittsburgh Steelers', 'Eagles|Philadelphia Eagles', 'Phillies', 'Pirates', 'Penguins|Pens', 'Flyers', '76ers|Sixers'],
      schooler: ['Philadelphia Union|Union', 'State College Spikes|Spikes', 'Hershey Bears', 'Altoona Curve|Curve', 'Lehigh Valley IronPigs|IronPigs', 'Harrisburg Senators', 'Erie SeaWolves|SeaWolves', 'Reading Fightin Phils|Fightin Phils', 'Scranton/Wilkes-Barre RailRiders|RailRiders', 'Wilkes-Barre/Scranton Penguins|Baby Pens'],
      rare: ['Lehigh Valley Phantoms|Phantoms', 'Philadelphia Wings|Wings', 'Pittsburgh Riverhounds|Riverhounds', 'Erie Otters|Otters'],
      deepcut: ['Johnstown Tomahawks', 'Reading Royals'],
      krillion: ['Williamsport Crosscutters|Crosscutters#Little League\'s hometown has its own team too.'],
    }),
    q('Name a Penn State student organization', {
      plankton: ['THON', 'Blue Band|Penn State Blue Band|Marching Blue Band'],
      schooler: ['UPUA|University Park Undergraduate Association|Student government', 'IFC|Interfraternity Council', 'Panhellenic|Panhellenic Council', 'Lion Ambassadors', 'Glee Club|Penn State Glee Club', 'Penn State Thespians|Thespians', 'Student Programming Association|SPA', 'Outing Club|Penn State Outing Club', 'ROTC|Army ROTC|Navy ROTC|Air Force ROTC', 'The Daily Collegian|Daily Collegian', 'Cheerleading|Penn State Cheerleading'],
      rare: ['Skull and Bones', 'Parmi Nous', 'Hillel', 'Model UN|Model United Nations', 'Habitat for Humanity', 'WKPS|The LION 90.7'],
      deepcut: ['Lionettes|Penn State Lionettes'],
      krillion: ['Lion\'s Paw|Lions Paw#The secret society that helped save Mount Nittany.'],
    }),
  ),
];

// Expand the compact format into { id, text, answers: [{answer, tier, aliases, quip}] }.
const parse = entry => {
  const [names, quip] = entry.split('#');
  const [answer, ...aliases] = names.split('|').map(s => s.trim()).filter(Boolean);
  return { answer, aliases, ...(quip ? { quip: quip.trim() } : {}) };
};
export const BANK = DAYS.map((prompts, d) => prompts.map((p, i) => ({
  id: `d${d + 1}p${i + 1}`,
  text: p.text,
  answers: Object.entries(p.tiers).flatMap(([tier, list]) => list.map(e => ({ ...parse(e), tier }))),
})));
