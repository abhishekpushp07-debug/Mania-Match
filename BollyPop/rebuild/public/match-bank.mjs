// Each source is [section index, row in section, PDF page]. The printed
// bank in Mania-Match-reference/bank/printed_records.csv resolves these references.
// Optional names after a source indicate other answers to avoid on the same board.
// Short display labels keep the original facts, including film and song titles.

const starters = {
  bollywood: [
    ["Aamir Khan", ["Lagaan", [5, 370, 17]]],
    ["SRK", ["Darr", [5, 283, 14]], ["Swades", [5, 412, 19]], ["DDLJ", [5, 302, 14]], ["Chak De! India", [5, 452, 20]], ["My Name Is Khan", [5, 493, 22]]],
    ["Lata Mangeshkar", ["Lag Ja Gale", [5, 62, 6]], ["Aayega Aanewala", [5, 1, 4]], ["Ajeeb Dastan", [5, 43, 5]]],
    ["Salman Khan", ["Dabangg", [5, 492, 22]], ["Sultan", [5, 589, 25]]],
    ["Akshay Kumar", ["Airlift", [5, 596, 26]]],
    ["Ajay Devgn", ["Singham", [5, 510, 22]]],
    ["Amitabh Bachchan", ["Zanjeer", [5, 122, 8]]],
    ["Rajesh Khanna", ["Amar Prem", [5, 113, 8]]],
    ["Shahid Kapoor", ["Jab We Met", [5, 454, 20]]],
  ],
  cricket: [
    ["Rohit Sharma", ["Hitman", [8, 2, 33]]],
    ["MS Dhoni", ["Captain Cool", [8, 3, 33]], ["Mahi", [8, 3, 33]], ["Thala", [8, 3, 33]], ["2011 winning six", [24, 7, 38]]],
    ["Virat Kohli", ["King Kohli", [8, 1, 33]], ["Chiku", [8, 1, 33]], ["Jersey 18", [27, 3, 40]]],
    ["Sachin Tendulkar", ["Master Blaster", [9, 1, 34]], ["Jersey 10", [27, 1, 40]], ["100 intl. tons", [24, 1, 38]]],
    ["Rahul Dravid", ["The Wall", [9, 2, 34]]],
    ["Sourav Ganguly", ["Dada", [9, 3, 34]]],
    ["Anil Kumble", ["Jumbo", [9, 6, 34]]],
    ["Virender Sehwag", ["Viru", [9, 4, 34]]],
    ["Harbhajan Singh", ["Turbanator", [9, 8, 34]]],
  ],
  politics: [
    ["BJP", ["Lotus", [62, 2, 57]]],
    ["Mahatma Gandhi", ["Bapu", [47, 2, 50]], ["Father of the Nation", [47, 1, 50]], ["Mahatma", [47, 3, 50]], ["Hind Swaraj", [49, 1, 51]]],
    ["Jawaharlal Nehru", ["Chacha", [47, 4, 50]], ["Discovery of India", [49, 3, 51]], ["1st Prime Minister", [60, 1, 56]]],
    ["B. R. Ambedkar", ["Babasaheb", [47, 8, 50]], ["Annihilation of Caste", [49, 5, 51]], ["Drafting Chair", [60, 47, 56]]],
    ["INC", ["Hand", [62, 1, 57]]],
    ["Sardar Patel", ["Iron Man of India", [47, 5, 50]]],
    ["Subhas C. Bose", ["Netaji", [47, 7, 50]]],
    ["Lal Bahadur Shastri", ["Jai Jawan Jai Kisan", [45, 7, 50]]],
    ["Bal Gangadhar Tilak", ["Lokmanya", [47, 9, 50]]],
  ],
};

const banks = {
  bollywood: [
    { relation: "Films by actor", rows: [
      ["SRK", ["Swades", [5, 412, 19]], ["DDLJ", [5, 302, 14]], ["Chak De! India", [5, 452, 20]], ["My Name Is Khan", [5, 493, 22]], ["Fan", [5, 598, 26]], ["Pathaan", [5, 674, 28], ["Salman Khan"]], ["Jawan", [5, 675, 28]]],
      ["Aamir Khan", ["Lagaan", [5, 370, 17]], ["Taare Zameen Par", [5, 451, 20]], ["Dangal", [5, 588, 25]], ["Ghajini", [5, 466, 21]], ["Rang De Basanti", [5, 435, 19]], ["3 Idiots", [5, 480, 21]], ["Fanaa", [5, 441, 20]], ["PK", [5, 554, 24], ["Sanjay Dutt"]]],
      ["Salman Khan", ["Dabangg", [5, 492, 22]], ["Sultan", [5, 589, 25]], ["Tere Naam", [5, 399, 18]], ["Bajrangi Bhaijaan", [5, 569, 25]], ["Ek Tha Tiger", [5, 527, 23]], ["Wanted", [5, 485, 21]], ["Kick", [5, 559, 24]]],
      ["Hrithik Roshan", ["Krrish", [5, 437, 20]], ["Dhoom 2", [5, 438, 20]], ["Jodhaa Akbar", [5, 468, 21]], ["Super 30", [5, 647, 27]], ["Kaabil", [5, 616, 26]], ["War", [5, 641, 27]], ["Fiza", [5, 363, 17]], ["Lakshya", [5, 417, 19], ["Amitabh Bachchan"]]],
      ["Akshay Kumar", ["Airlift", [5, 596, 26]], ["Kesari", [5, 645, 27]], ["Rowdy Rathore", [5, 532, 23]], ["Rustom", [5, 597, 26]], ["Phir Hera Pheri", [5, 445, 20]], ["Welcome", [5, 458, 20], ["Anil Kapoor"]], ["Baby", [5, 582, 25]]],
      ["Ajay Devgn", ["Singham", [5, 510, 22]], ["Drishyam", [5, 574, 25]], ["Raid", [5, 637, 27]], ["Maidaan", [5, 701, 29]], ["Phool Aur Kaante", [5, 266, 13]], ["Company", [5, 387, 18]], ["Omkara", [5, 440, 20]]],
      ["Amitabh Bachchan", ["Zanjeer", [5, 122, 8]], ["Deewaar", [5, 143, 9]], ["Coolie", [5, 218, 11]], ["Kaalia", [5, 203, 11]], ["Shahenshah", [5, 248, 12]], ["Paa", [5, 487, 21]], ["Don (1978)", [5, 169, 10]]],
      ["Rajesh Khanna", ["Amar Prem", [5, 113, 8]], ["Kati Patang", [5, 108, 7]], ["Anand", [5, 109, 8], ["Amitabh Bachchan"]], ["Haathi Mere Saathi", [5, 110, 8]], ["Aradhana", [5, 96, 7]], ["Bawarchi", [5, 116, 8]], ["Do Raaste", [5, 97, 7]]],
      ["Shahid Kapoor", ["Jab We Met", [5, 454, 20]], ["Kabir Singh", [5, 640, 27]], ["Kaminey", [5, 484, 21]], ["Vivah", [5, 443, 20]], ["Ishq Vishk", [5, 408, 18]], ["Haider", [5, 556, 24], ["Irrfan Khan"]], ["R... Rajkumar", [5, 552, 24]]],
      ["Ranbir Kapoor", ["Rockstar", [5, 506, 22], ["Shammi Kapoor"]], ["Barfi!", [5, 519, 23]], ["Tamasha", [5, 578, 25]], ["Wake Up Sid", [5, 482, 21]], ["YJHD", [5, 537, 23]], ["Animal", [5, 676, 28], ["Anil Kapoor"]], ["Sanju", [5, 620, 27], ["Vicky Kaushal"]]],
      ["Ranveer Singh", ["Gully Boy", [5, 639, 27]], ["Bajirao Mastani", [5, 570, 25]], ["Lootera", [5, 547, 24]], ["Band Baaja Baaraat", [5, 495, 22]], ["83 (film)", [5, 658, 28]], ["Ram-Leela", [5, 541, 24]], ["Gunday", [5, 566, 25], ["Irrfan Khan"]]],
      ["Sunny Deol", ["Gadar", [5, 373, 17]], ["Gadar 2", [5, 677, 28]], ["Ghayal", [5, 260, 13]], ["Ghatak", [5, 312, 15]], ["Border", [5, 321, 15]], ["Damini", [5, 287, 14]], ["Betaab", [5, 216, 11], ["Shammi Kapoor"]]],
      ["Sanjay Dutt", ["Munna Bhai MBBS", [5, 397, 18]], ["Khalnayak", [5, 284, 14]], ["Lage Raho Munna…", [5, 436, 19]], ["Vaastav", [5, 350, 16]], ["Sadak", [5, 271, 13]], ["Rocky", [5, 201, 11]], ["Naam", [5, 238, 12]]],
      ["Anil Kapoor", ["Mr. India", [5, 242, 12]], ["Tezaab", [5, 247, 12]], ["Nayak", [5, 378, 17]], ["Parinda", [5, 256, 13]], ["1942: A Love Story", [5, 294, 14]], ["Ram Lakhan", [5, 254, 12]], ["Woh 7 Din", [5, 226, 12]]],
      ["Dev Anand", ["Guide", [5, 65, 6]], ["Jewel Thief", [5, 83, 7]], ["Johny Mera Naam", [5, 104, 7]], ["Kala Pani", [5, 29, 5]], ["Hum Dono", [5, 46, 5]], ["Taxi Driver", [5, 11, 4]], ["Baazi", [5, 4, 4]]],
      ["Dilip Kumar", ["Naya Daur", [5, 20, 4]], ["Mughal-e-Azam", [5, 39, 5]], ["Gunga Jumna", [5, 47, 5]], ["Madhumati", [5, 25, 5]], ["Ram Aur Shyam", [5, 82, 7]], ["Devdas (1955)", [5, 13, 4]], ["Yahudi", [5, 28, 5]]],
      ["Raj Kapoor", ["Awaara", [5, 3, 4]], ["Shree 420", [5, 12, 4]], ["Jis Desh Mein…", [5, 42, 5]], ["Anari", [5, 34, 5]], ["Barsaat (1949)", [5, 2, 4]], ["Chori Chori", [5, 16, 4]], ["Phir Subah Hogi", [5, 31, 5]]],
      ["Shammi Kapoor", ["Junglee", [5, 45, 5]], ["Kashmir Ki Kali", [5, 63, 6]], ["Brahmachari", [5, 90, 7]], ["Teesri Manzil", [5, 73, 6]], ["Professor", [5, 51, 5]], ["Tumsa Nahin Dekha", [5, 22, 5]], ["Dil Deke Dekho", [5, 37, 5]]],
      ["Govinda", ["Hero No. 1", [5, 328, 15]], ["Aankhen (1993)", [5, 286, 14]], ["Saajan Chale…", [5, 317, 15]], ["Partner", [5, 459, 20], ["Salman Khan"]], ["Bhagam Bhag", [5, 448, 20], ["Akshay Kumar"]], ["Khudgarz", [5, 244, 12]], ["Hum", [5, 267, 13], ["Amitabh Bachchan"]]],
      ["Ayushmann", ["Vicky Donor", [5, 522, 23]], ["Andhadhun", [5, 621, 27]], ["Badhaai Ho", [5, 624, 27]], ["Article 15", [5, 643, 27]], ["Dream Girl (2019)", [5, 649, 28]], ["Bareilly Ki Barfi", [5, 607, 26], ["Rajkummar Rao"]]],
      ["Irrfan Khan", ["The Lunchbox", [5, 543, 24]], ["Hindi Medium", [5, 609, 26]], ["Paan Singh Tomar", [5, 524, 23]], ["Maqbool", [5, 406, 18]], ["Life in a Metro", [5, 457, 20]], ["Aaja Nachle", [5, 465, 21]], ["New York", [5, 489, 22]]],
      ["Vicky Kaushal", ["Uri", [5, 638, 27]], ["Sardar Udham", [5, 660, 28]], ["Chhaava", [5, 704, 29]], ["Sam Bahadur", [5, 684, 29]], ["Masaan", [5, 576, 25]], ["Sanju", [5, 620, 27], ["Ranbir Kapoor"]], ["Raazi", [5, 623, 27]]],
      ["Rajkummar Rao", ["Stree", [5, 622, 27]], ["Shahid", [5, 553, 24]], ["Newton", [5, 608, 26]], ["Stree 2", [5, 688, 29]], ["Bareilly Ki Barfi", [5, 607, 26], ["Ayushmann"]], ["Kai Po Che", [5, 542, 24]], ["Talaash", [5, 531, 23], ["Aamir Khan"]]],
      ["Kartik Aaryan", ["Luka Chuppi", [5, 648, 28]], ["Bhool Bhulaiyaa 2", [5, 668, 28]], ["Sonu Ke Titu Ki…", [5, 626, 27]], ["Chandu Champion", [5, 698, 29]], ["Satyaprem Ki Katha", [5, 686, 29]], ["Bhool Bhulaiyaa 3", [5, 693, 29]]],
    ] },
    { relation: "Songs by singer", rows: [
      ["Lata Mangeshkar", ["Lag Ja Gale", [5, 62, 6]], ["Aayega Aanewala", [5, 1, 4]], ["Ajeeb Dastan", [5, 43, 5]], ["Pyar Kiya To…", [5, 39, 5]], ["Jiya Beqarar Hai", [5, 2, 4]], ["Shola Jo Bhadke", [5, 5, 4]]],
      ["Asha Bhosle", ["Dum Maro Dum", [5, 111, 8]], ["Piya Tu", [5, 112, 8]], ["In Aankhon Ki Masti", [5, 194, 10]], ["Yeh Mera Dil", [5, 169, 10]], ["Aaiye Meherbaan", [5, 27, 5]], ["Din Hain Bahar Ke", [5, 66, 6]], ["Jhumka Gira Re", [5, 74, 6]]],
      ["Kishore Kumar", ["Mere Sapno Ki Rani", [5, 96, 7]], ["Roop Tera Mastana", [5, 96, 7]], ["Pal Pal Dil Ke Paas", [5, 131, 8]], ["O Mere Dil Ke Chain", [5, 118, 8]], ["Dukhi Man Mere", [5, 17, 4]], ["Yeh Shaam Mastani", [5, 108, 7]]],
      ["Mohammed Rafi", ["Baharon Phool Barsao", [5, 79, 6]], ["Chaudhvin Ka Chand", [5, 40, 5]], ["Kya Hua Tera Wada", [5, 162, 9]], ["Dil Deke Dekho", [5, 37, 5]], ["Khoya Khoya Chand", [5, 44, 5]], ["Nain Lad Jaihen", [5, 47, 5]], ["Aye Gulbadan", [5, 51, 5]]],
      ["Mukesh", ["Jeena Yahan", [5, 103, 7]], ["Kahin Door", [5, 109, 8]], ["Dost Dost Na Raha", [5, 60, 6]], ["Awaara Hoon", [5, 3, 4]], ["Mera Naam Raju", [5, 42, 5]]],
      ["Manna Dey", ["Zindagi Kaisi Hai", [5, 109, 8]]],
      ["Hemant Kumar", ["Tum Pukar Lo", [5, 100, 7]], ["Jaane Woh Kaise", [5, 19, 4]]],
      ["Geeta Dutt", ["Waqt Ne Kiya", [5, 33, 5]], ["Babuji Dheere Chalna", [5, 9, 4]], ["Jaane Kahan Mera Jigar", [5, 14, 4], ["Mohammed Rafi"]], ["Chin Chin Chu", [5, 27, 5]]],
      ["Talat Mahmood", ["Jalte Hain Jiske Liye", [5, 35, 5]]],
      ["Kumar Sanu", ["Ek Ladki Ko Dekha", [5, 294, 14]], ["Ab Tere Bin", [5, 258, 13]], ["Tujhe Dekha To", [5, 302, 14], ["Lata Mangeshkar"]], ["Tu Tu Tu Tu Tara", [5, 281, 14]], ["Woh To Hai Albela", [5, 291, 14]], ["Kuch Na Kaho", [5, 294, 14]], ["Dard Karaara", [5, 575, 25]]],
      ["Udit Narayan", ["Papa Kehte Hain", [5, 246, 12]], ["Mitwa", [5, 370, 17], ["Alka Yagnik", "Sukhwinder Singh"]], ["Main Nikla Gaddi", [5, 373, 17]], ["Pehla Nasha", [5, 272, 13]], ["Jaadu Teri Nazar", [5, 283, 14]], ["Ho Nahin Sakta", [5, 318, 15]], ["Yeh Tara Woh Tara", [5, 412, 19]]],
      ["Alka Yagnik", ["Tip Tip Barsa Pani", [5, 293, 14], ["Udit Narayan"]], ["Ek Do Teen", [5, 247, 12]], ["Gali Mein Aaj Chand", [5, 343, 16]], ["So Gaya Yeh Jahan", [5, 247, 12]], ["Aaja Sajan Aaja", [5, 284, 14]], ["Bahon Ke Darmiyan", [5, 313, 15]]],
      ["Kavita Krishnamurthy", ["Hawa Hawai", [5, 242, 12]], ["Pyar Hua Chupke Se", [5, 294, 14]], ["Tu Hi Re", [5, 305, 14]], ["I Love My India", [5, 323, 15]], ["Gupt Gupt", [5, 327, 15]]],
      ["Sonu Nigam", ["Kal Ho Naa Ho", [5, 396, 18]], ["Abhi Mujh Mein…", [5, 526, 23]], ["Main Agar Kahoon", [5, 453, 20], ["Shreya Ghoshal"]], ["Sandese Aate Hain", [5, 321, 15]], ["Tanhayee", [5, 371, 17]], ["Saathiya", [5, 388, 18]]],
      ["Shreya Ghoshal", ["Ghoomar", [5, 619, 26]], ["Slow Motion", [5, 644, 27]], ["Chann Chann", [5, 397, 18]], ["Shikdum", [5, 411, 19]], ["Dhoom Taana", [5, 453, 20]], ["Yeh Ishq Hai", [5, 454, 20]], ["Mere Dholna", [5, 455, 20]]],
      ["Sunidhi Chauhan", ["Sheila Ki Jawani", [5, 497, 22]], ["Beedi", [5, 440, 20], ["Sukhwinder Singh"]], ["Ainvayi Ainvayi", [5, 495, 22]], ["Dhoom Machale", [5, 411, 19]], ["Mehboob Mere", [5, 363, 17]], ["Bumbro Bumbro", [5, 365, 17]], ["Saiyyan", [5, 378, 17]]],
      ["Arijit Singh", ["Tum Hi Ho", [5, 538, 23]], ["Channa Mereya", [5, 591, 25]], ["Kesariya", [5, 667, 28]], ["Phir Mohabbat", [5, 517, 23]], ["Saawali Si Raat", [5, 519, 23]], ["Duaa", [5, 535, 23]], ["Ilahi", [5, 537, 23]]],
      ["KK", ["Tadap Tadap", [5, 345, 16]], ["Khuda Jaane", [5, 476, 21]], ["Zara Sa", [5, 479, 21]], ["Dus Bahane", [5, 426, 19]], ["Aashayein", [5, 430, 19]], ["Touch Me", [5, 438, 20]], ["Ajab Si", [5, 453, 20]]],
      ["Sukhwinder Singh", ["Chaiyya Chaiyya", [5, 333, 16]], ["Kar Har Maidaan", [5, 620, 27], ["Shreya Ghoshal"]], ["Nahin Samne Tu", [5, 346, 16]], ["Ruth Aa Gayi Re", [5, 357, 17]], ["Maahi Ve (Kaante)", [5, 386, 18]], ["Lagan Lagi", [5, 399, 18]]],
      ["A. R. Rahman", ["Roobaroo", [5, 435, 19]], ["Khalbali", [5, 435, 19]], ["Chale Chalo", [5, 370, 17]], ["Mera Yaar Mila De", [5, 388, 18]], ["Kabhi Neem Neem", [5, 415, 19]], ["Dhakka Laga Bukka", [5, 415, 19]]],
    ] },
    { relation: "Films by actress", rows: [
      ["Sridevi", ["English Vinglish", [5, 523, 23]], ["Chandni", [5, 253, 12]], ["Lamhe", [5, 268, 13]], ["Mr. India", [5, 242, 12]], ["Nagina", [5, 239, 12]], ["Sadma", [5, 220, 11]], ["Himmatwala", [5, 225, 12]]],
      ["Madhuri Dixit", ["Tezaab", [5, 247, 12]], ["Beta", [5, 274, 13]], ["HAHK", [5, 292, 14]], ["Aaja Nachle", [5, 465, 21]], ["Raja", [5, 309, 15]], ["Saajan", [5, 264, 13]], ["Dayavan", [5, 251, 12]]],
      ["Kajol", ["DDLJ", [5, 302, 14]], ["KKHH", [5, 332, 16], ["Rani Mukerji"]], ["Fanaa", [5, 441, 20], ["Tabu"]], ["My Name Is Khan", [5, 493, 22]], ["Pyaar To Hona…", [5, 340, 16]], ["Tanhaji", [5, 654, 28]], ["Baazigar", [5, 282, 14]]],
      ["Deepika Padukone", ["Piku", [5, 571, 25]], ["Padmaavat", [5, 619, 26]], ["Chennai Express", [5, 539, 23]], ["Om Shanti Om", [5, 453, 20]], ["Tamasha", [5, 578, 25]], ["Ram-Leela", [5, 541, 24]], ["Bachna Ae Haseeno", [5, 476, 21]]],
      ["Alia Bhatt", ["Raazi", [5, 623, 27]], ["Gangubai", [5, 663, 28]], ["Highway", [5, 558, 24]], ["2 States", [5, 557, 24]], ["Dear Zindagi", [5, 601, 26]], ["Gully Boy", [5, 639, 27]], ["Shaandaar", [5, 586, 25]]],
      ["Vidya Balan", ["Kahaani", [5, 521, 23]], ["The Dirty Picture", [5, 507, 22]], ["Tumhari Sulu", [5, 613, 26]], ["Bhool Bhulaiyaa", [5, 455, 20]], ["Parineeta", [5, 423, 19]], ["Guru", [5, 456, 20], ["Aishwarya Rai"]], ["Heyy Babyy", [5, 460, 20]]],
      ["Kangana Ranaut", ["Queen", [5, 555, 24]], ["Tanu Weds Manu", [5, 514, 22]], ["Manikarnika", [5, 651, 28]], ["Gangster", [5, 444, 20]], ["Fashion", [5, 475, 21], ["Priyanka Chopra"]], ["Life in a Metro", [5, 457, 20]], ["Krrish 3", [5, 546, 24], ["Priyanka Chopra"]]],
      ["Priyanka Chopra", ["Mary Kom", [5, 564, 24]], ["Fashion", [5, 475, 21], ["Kangana Ranaut"]], ["7 Khoon Maaf", [5, 516, 23]], ["Dostana (2008)", [5, 473, 21]], ["Don 2", [5, 512, 22]], ["Gunday", [5, 566, 25]], ["Andaaz", [5, 403, 18]]],
      ["Kareena Kapoor", ["Jab We Met", [5, 454, 20]], ["Omkara", [5, 440, 20]], ["Veere Di Wedding", [5, 630, 27]], ["Kurbaan", [5, 490, 22]], ["Asoka", [5, 374, 17]], ["Crew", [5, 697, 29], ["Kriti Sanon", "Tabu"]], ["Refugee", [5, 361, 17]]],
      ["Rani Mukerji", ["Black", [5, 421, 19]], ["Saathiya", [5, 388, 18]], ["Hum Tum", [5, 413, 19]], ["Bunty Aur Babli", [5, 422, 19]], ["Chalte Chalte", [5, 401, 18]], ["KKHH", [5, 332, 16], ["Kajol"]], ["Ghulam", [5, 336, 16]]],
      ["Tabu", ["Maachis", [5, 316, 15]], ["Chandni Bar", [5, 382, 18]], ["Virasat", [5, 329, 15]], ["Maqbool", [5, 406, 18]], ["Drishyam", [5, 574, 25]], ["Andhadhun", [5, 621, 27]], ["Vijaypath", [5, 299, 14]]],
      ["Aishwarya Rai", ["Jodhaa Akbar", [5, 468, 21]], ["Taal", [5, 346, 16]], ["Guzaarish", [5, 501, 22]], ["HDDCS", [5, 345, 16]], ["Guru", [5, 456, 20], ["Vidya Balan"]], ["Devdas (2002)", [5, 385, 18], ["Madhuri Dixit"]], ["Mohabbatein", [5, 359, 17]]],
      ["Hema Malini", ["Sholay", [5, 142, 9]], ["Seeta Aur Geeta", [5, 115, 8]], ["Dream Girl (1977)", [5, 167, 9]], ["Satte Pe Satta", [5, 206, 11]], ["Baghban", [5, 400, 18]], ["Johny Mera Naam", [5, 104, 7]], ["Dost", [5, 141, 9]]],
      ["Rekha", ["Khoon Bhari Maang", [5, 250, 12]], ["Umrao Jaan (1981)", [5, 194, 10]], ["Khubsoorat (1980)", [5, 190, 10]], ["Silsila", [5, 195, 10]], ["Ijaazat", [5, 243, 12]], ["Namak Haraam", [5, 125, 8]], ["Dharmatma", [5, 149, 9], ["Hema Malini"]]],
      ["Kriti Sanon", ["Mimi", [5, 661, 28]], ["Bareilly Ki Barfi", [5, 607, 26]], ["Luka Chuppi", [5, 648, 28]], ["Bhediya", [5, 672, 28]], ["Crew", [5, 697, 29], ["Kareena Kapoor", "Tabu"]], ["Dilwale (2015)", [5, 579, 25], ["Kajol"]], ["Adipurush", [5, 687, 29]]],
      ["Taapsee Pannu", ["Thappad", [5, 655, 28]], ["Pink", [5, 590, 25]], ["Manmarziyaan", [5, 633, 27]], ["Dunki", [5, 682, 29]], ["Baby", [5, 582, 25]]],
    ] },
    { relation: "Films by director", rows: [
      ["Rajkumar Hirani", ["3 Idiots", [5, 480, 21]], ["PK", [5, 554, 24]], ["Sanju", [5, 620, 27]], ["Dunki", [5, 682, 29]], ["Munna Bhai MBBS", [5, 397, 18]]],
      ["S. L. Bhansali", ["Devdas (2002)", [5, 385, 18]], ["Black", [5, 421, 19]], ["Bajirao Mastani", [5, 570, 25]], ["Padmaavat", [5, 619, 26]], ["Gangubai", [5, 663, 28]], ["HDDCS", [5, 345, 16]], ["Saawariya", [5, 462, 20]]],
      ["Karan Johar", ["KKHH", [5, 332, 16]], ["K3G", [5, 372, 17]], ["My Name Is Khan", [5, 493, 22]], ["Ae Dil Hai Mushkil", [5, 591, 25]], ["Rocky Aur Rani…", [5, 678, 28]], ["KANK", [5, 442, 20]]],
      ["Yash Chopra", ["Silsila", [5, 195, 10]], ["Lamhe", [5, 268, 13]], ["Veer-Zaara", [5, 409, 18]], ["Darr", [5, 283, 14]], ["DTPH", [5, 322, 15]], ["Deewaar", [5, 143, 9]], ["Dhool Ka Phool", [5, 36, 5]]],
      ["Rohit Shetty", ["Singham", [5, 510, 22]], ["Golmaal (2006)", [5, 447, 20]], ["Chennai Express", [5, 539, 23]], ["Simmba", [5, 627, 27]], ["Sooryavanshi", [5, 657, 28]], ["Dilwale (2015)", [5, 579, 25]], ["Singham Again", [5, 694, 29]]],
      ["Zoya Akhtar", ["ZNMD", [5, 505, 22]], ["Gully Boy", [5, 639, 27]], ["Dil Dhadakne Do", [5, 572, 25]]],
      ["Vishal Bhardwaj", ["Maqbool", [5, 406, 18]], ["Omkara", [5, 440, 20]], ["Haider", [5, 556, 24]], ["Kaminey", [5, 484, 21]], ["7 Khoon Maaf", [5, 516, 23]]],
      ["Imtiaz Ali", ["Jab We Met", [5, 454, 20]], ["Rockstar", [5, 506, 22]], ["Tamasha", [5, 578, 25]], ["Highway", [5, 558, 24]], ["Love Aaj Kal (2009)", [5, 483, 21]]],
      ["Farah Khan", ["Main Hoon Na", [5, 410, 19]], ["Om Shanti Om", [5, 453, 20]], ["Tees Maar Khan", [5, 497, 22]], ["Happy New Year", [5, 561, 24]]],
      ["Subhash Ghai", ["Karz", [5, 187, 10]], ["Ram Lakhan", [5, 254, 12]], ["Khalnayak", [5, 284, 14]], ["Pardes", [5, 323, 15]], ["Taal", [5, 346, 16]], ["Kalicharan", [5, 160, 9]], ["Hero", [5, 215, 11]]],
      ["Hrishikesh Mukherjee", ["Anand", [5, 109, 8]], ["Gol Maal (1979)", [5, 177, 10]], ["Chupke Chupke", [5, 145, 9]], ["Abhimaan", [5, 124, 8]], ["Bawarchi", [5, 116, 8]], ["Anari", [5, 34, 5]], ["Asli Naqli", [5, 53, 6]]],
      ["Mani Ratnam", ["Guru", [5, 456, 20]], ["Dil Se", [5, 333, 16]], ["Roja", [5, 276, 13]], ["Bombay", [5, 305, 14]], ["Yuva", [5, 415, 19]]],
      ["Ram Gopal Varma", ["Satya", [5, 334, 16]], ["Company", [5, 387, 18]], ["Rangeela", [5, 303, 14]], ["Sarkar", [5, 428, 19]], ["Bhoot", [5, 405, 18]], ["Mast", [5, 356, 17]]],
      ["Rakesh Roshan", ["Krrish", [5, 437, 20]], ["Koi Mil Gaya", [5, 398, 18]], ["Karan Arjun", [5, 304, 14]], ["Kaho Naa Pyaar Hai", [5, 358, 17]], ["Krrish 3", [5, 546, 24]], ["Khudgarz", [5, 244, 12]], ["Khoon Bhari Maang", [5, 250, 12]]],
    ] },
  ],
  cricket: [
    { relation: "Players, nicknames and feats", rows: [
      ["Rohit Sharma", ["Hitman", [8, 2, 33]], ["264 in an ODI", [24, 6, 38]], ["3 ODI double tons", [24, 11, 38]], ["5 tons in a WC", [24, 27, 38]], ["127 at The Oval", [26, 36, 39]]],
      ["MS Dhoni", ["Captain Cool", [8, 3, 33]], ["Mahi", [8, 3, 33]], ["Thala", [8, 3, 33]], ["2011 winning six", [24, 7, 38]], ["Helicopter shot", [24, 14, 38]], ["Jersey 7", [27, 2, 40]], ["183* ODI best", [27, 38, 40]], ["2011 final MVP", [25, 10, 39]], ["First CSK captain", [24, 68, 39]]],
      ["Virat Kohli", ["King Kohli", [8, 1, 33]], ["Chiku", [8, 1, 33]], ["Jersey 18", [27, 3, 40]], ["50th ODI ton", [24, 12, 38]], ["973 in one IPL", [24, 40, 39]], ["765 in a WC", [24, 13, 38]], ["82* at MCG", [26, 27, 39]]],
      ["Sachin Tendulkar", ["Master Blaster", [9, 1, 34]], ["Jersey 10", [27, 1, 40]], ["100 intl. tons", [24, 1, 38]], ["1st men’s ODI 200", [24, 2, 38]], ["241* at Sydney", [26, 10, 39]], ["First athlete Ratna", [24, 56, 39]]],
      ["Rahul Dravid", ["The Wall", [9, 2, 34]], ["Jammy", [9, 2, 34]], ["Most Test balls", [24, 78, 39]], ["180 at Eden", [26, 3, 39]], ["233 at Adelaide", [26, 11, 39]], ["Coach 2021–24", [33, 1, 43]]],
      ["Sourav Ganguly", ["Dada", [9, 3, 34]], ["Prince of Kolkata", [9, 3, 34]], ["First KKR captain", [24, 71, 39]], ["Lord’s shirt wave", [26, 2, 39]], ["183 at Taunton", [26, 13, 39]], ["1996 Lord’s debut ton", [24, 32, 38]]],
      ["Anil Kumble", ["Jumbo", [9, 6, 34]], ["10 in an innings", [24, 3, 38]], ["1st Indian 500 wkts", [24, 31, 38]], ["Broken-jaw spell", [26, 47, 40]]],
      ["Virender Sehwag", ["Nawab of Najafgarh", [9, 4, 34]], ["Viru", [9, 4, 34]], ["1st Indian Test 300", [24, 4, 38]], ["219 at Indore", [26, 44, 40]], ["Multan triple ton", [26, 15, 39]], ["First T20I captain", [24, 62, 39]]],
      ["Harbhajan Singh", ["Turbanator", [9, 8, 34]], ["Bhajji", [9, 8, 34]], ["1st Indian Test hat-trick", [24, 17, 38]], ["13 wickets at Eden", [26, 4, 39]]],
      ["Kapil Dev", ["Haryana Hurricane", [10, 1, 35]], ["175* in 1983", [24, 8, 38]], ["1st Indian 400 wkts", [24, 30, 38]], ["Natraj shot", [24, 60, 39]], ["Viv Richards catch", [26, 49, 40]]],
      ["Sunil Gavaskar", ["Sunny", [10, 2, 35]], ["Little Master", [10, 2, 35]], ["1st Test 10,000", [24, 9, 38]], ["774 in debut series", [24, 36, 38]], ["221 at The Oval", [26, 55, 40]], ["1st Indian 100 Tests", [24, 58, 39]]],
      ["VVS Laxman", ["Very Very Special", [9, 5, 34]], ["281 after follow-on", [24, 10, 38]], ["First Deccan captain", [24, 74, 39]]],
      ["Yuvraj Singh", ["Yuvi", [9, 7, 34]], ["6 sixes in a T20I", [24, 5, 38]], ["12-ball T20I fifty", [24, 38, 39]], ["70 off 30 vs AUS", [26, 23, 39]]],
      ["R. Ashwin", ["Ash Anna", [8, 13, 33]], ["500th at Rajkot", [24, 75, 39]], ["Most India Test POTS", [24, 76, 39]]],
      ["Rishabh Pant", ["Spidey", [8, 9, 33]], ["89* at the Gabba", [24, 23, 38]], ["Fastest India Test 50", [24, 46, 39]]],
      ["Jasprit Bumrah", ["Boom Boom", [8, 4, 33]], ["35 off a Test over", [24, 45, 39]], ["Jamaica hat-trick", [24, 53, 39]], ["6/19 at The Oval", [27, 55, 40]]],
      ["Mohammed Shami", ["7 in 2023 WC semi", [24, 43, 39]], ["2019 WC hat-trick", [24, 52, 39]], ["2021 Lord’s stand", [26, 35, 39]]],
      ["Mohammed Siraj", ["Miyan Magic", [8, 12, 33]], ["6/21 in Asia final", [24, 44, 39]], ["5 wkts at Gabba", [26, 33, 39]], ["6/15 at Cape Town", [26, 75, 40]]],
      ["Irfan Pathan", ["First-over hat-trick", [24, 19, 38]], ["3/16 in 2007 final", [26, 60, 40]]],
      ["Suresh Raina", ["Chinna Thala", [9, 11, 34]], ["Mr. IPL", [9, 11, 34]], ["1st India T20I ton", [24, 26, 38]], ["1st India all-format ton", [24, 37, 39]]],
      ["Yashasvi Jaiswal", ["13-ball IPL fifty", [24, 39, 39]], ["214* at Rajkot", [26, 71, 40]]],
      ["Shubman Gill", ["Prince", [8, 7, 33]], ["Youngest ODI 200", [24, 47, 39]], ["208 at Hyderabad", [26, 72, 40]]],
      ["Mithali Raj", ["First India W 10k", [24, 63, 39]], ["2017 India W skipper", [19, 22, 37]], ["200 times W captain", [33, 39, 43]]],
      ["Harmanpreet Kaur", ["Harry", [11, 3, 35]], ["171* in a WC semi", [24, 65, 39]], ["First India W T20I ton", [24, 66, 39]], ["2025 W WC captain", [33, 40, 44]]],
      ["Shafali Verma", ["Youngest India debut", [24, 67, 39]], ["2025 W final MVP", [25, 26, 39]]],
      ["Jhulan Goswami", ["Chakda Express", [11, 2, 35]], ["Most W ODI wickets", [24, 64, 39]]],
      ["Rinku Singh", ["5 sixes in IPL chase", [24, 24, 38]]],
    ] },
    { relation: "Tournament champions", rows: [
      ["RR", ["2008 IPL win", [12, 1, 36]]],
      ["Deccan Chargers", ["2009 IPL win", [12, 2, 36]]],
      ["CSK", ["2010 IPL win", [12, 3, 36]], ["2011 IPL win", [12, 4, 36]], ["2018 IPL win", [12, 11, 36]], ["2021 IPL win", [12, 14, 36]], ["2023 IPL win", [12, 16, 36]]],
      ["KKR", ["2012 IPL win", [12, 5, 36]], ["2014 IPL win", [12, 7, 36]], ["2024 IPL win", [12, 17, 36]]],
      ["MI", ["2013 IPL win", [12, 6, 36]], ["2015 IPL win", [12, 8, 36]], ["2017 IPL win", [12, 10, 36]], ["2019 IPL win", [12, 12, 36]], ["2020 IPL win", [12, 13, 36]]],
      ["SRH", ["2016 IPL win", [12, 9, 36]]],
      ["GT", ["2022 IPL win", [12, 15, 36]]],
      ["RCB", ["2025 IPL win", [12, 18, 36]]],
      ["West Indies", ["1975 ODI WC win", [14, 1, 36]], ["1979 ODI WC win", [14, 2, 36]], ["2012 T20 WC win", [15, 4, 36]], ["2016 T20 WC win", [15, 6, 36]], ["2004 CT win", [16, 3, 36]]],
      ["India", ["1983 ODI WC win", [14, 3, 36]], ["2011 ODI WC win", [14, 10, 36]], ["2007 T20 WC win", [15, 1, 36]], ["2024 T20 WC win", [15, 9, 36]], ["2013 CT win", [16, 6, 36]], ["2025 CT win", [16, 8, 36]], ["1984 Asia Cup win", [16, 12, 36]], ["1988 Asia Cup win", [16, 14, 36]], ["1995 Asia Cup win", [16, 15, 36]], ["2010 Asia Cup win", [16, 20, 36]], ["2016 Asia Cup win", [16, 23, 36]], ["2018 Asia Cup win", [16, 24, 36]], ["2023 Asia Cup win", [16, 26, 36]], ["2025 Asia Cup win", [16, 27, 36]], ["2025 Women’s WC win", [16, 31, 36]]],
      ["Australia", ["1987 ODI WC win", [14, 4, 36]], ["1999 ODI WC win", [14, 7, 36]], ["2003 ODI WC win", [14, 8, 36]], ["2007 ODI WC win", [14, 9, 36]], ["2015 ODI WC win", [14, 11, 36]], ["2023 ODI WC win", [14, 13, 36]], ["2021 T20 WC win", [15, 7, 36]], ["2006 CT win", [16, 4, 36]], ["2009 CT win", [16, 5, 36]], ["2023 WTC win", [16, 10, 36]]],
      ["Pakistan", ["1992 ODI WC win", [14, 5, 36]], ["2009 T20 WC win", [15, 2, 36]], ["2017 CT win", [16, 7, 36]], ["2000 Asia Cup win", [16, 17, 36]], ["2012 Asia Cup win", [16, 21, 36]]],
      ["Sri Lanka", ["1996 ODI WC win", [14, 6, 36]], ["2014 T20 WC win", [15, 5, 36]], ["1986 Asia Cup win", [16, 13, 36]], ["1997 Asia Cup win", [16, 16, 36]], ["2004 Asia Cup win", [16, 18, 36]], ["2008 Asia Cup win", [16, 19, 36]], ["2014 Asia Cup win", [16, 22, 36]], ["2022 Asia Cup win", [16, 25, 36]]],
      ["England", ["2019 ODI WC win", [14, 12, 36]], ["2010 T20 WC win", [15, 3, 36]], ["2022 T20 WC win", [15, 8, 36]]],
      ["South Africa", ["1998 CT win", [16, 1, 36]], ["2025 WTC win", [16, 11, 36]]],
      ["New Zealand", ["2000 CT win", [16, 2, 36]], ["2021 WTC win", [16, 9, 36]]],
      ["MI Women", ["2023 WPL win", [16, 28, 36]], ["2025 WPL win", [16, 30, 36]]],
      ["RCB Women", ["2024 WPL win", [16, 29, 36]]],
    ] },
    { relation: "Players by domestic team", rows: [
      ["Mumbai", ["Rohit Sharma", [8, 2, 33]], ["Suryakumar Yadav", [8, 8, 33]], ["Yashasvi Jaiswal", [8, 17, 33]], ["Shreyas Iyer", [8, 18, 33]], ["Shardul Thakur", [8, 27, 33]], ["Ajinkya Rahane", [8, 30, 33]], ["Shivam Dube", [8, 43, 33]], ["Sarfaraz Khan", [8, 48, 33]], ["Prithvi Shaw", [8, 51, 33]]],
      ["Delhi", ["Virat Kohli", [8, 1, 33]], ["Rishabh Pant", [8, 9, 33]], ["Shikhar Dhawan", [8, 29, 33]], ["Ishant Sharma", [8, 32, 33]], ["Harshit Rana", [8, 45, 33]], ["Mayank Yadav", [8, 58, 33]], ["Nitish Rana", [8, 62, 33]], ["Priyansh Arya", [8, 72, 33]], ["Digvesh Rathi", [8, 73, 33]]],
      ["Jharkhand", ["M.S. Dhoni", [8, 3, 33]], ["Ishan Kishan", [8, 19, 33]], ["Kumar Kushagra", [8, 96, 34]], ["Robin Minz", [8, 97, 34]], ["Anukul Roy", [8, 98, 34]], ["Varun Aaron", [9, 40, 34]], ["Shahbaz Nadeem", [9, 41, 34]], ["Saurabh Tiwary", [9, 42, 34]]],
      ["Karnataka", ["K.L. Rahul", [8, 10, 33]], ["Prasidh Krishna", [8, 39, 33]], ["Devdutt Padikkal", [8, 50, 33]], ["Mayank Agarwal", [8, 52, 33]], ["Karun Nair", [8, 54, 33]], ["Vyshak Vijaykumar", [8, 80, 33]], ["Rahul Dravid", [9, 2, 34]], ["Anil Kumble", [9, 6, 34]], ["Robin Uthappa", [9, 14, 34]]],
      ["Tamil Nadu", ["Ravichandran Ashwin", [8, 13, 33]], ["Washington Sundar", [8, 26, 33]], ["Varun Chakaravarthy", [8, 34, 33]], ["T. Natarajan", [8, 38, 33]], ["B. Sai Sudharsan", [8, 46, 33]], ["R. Sai Kishore", [8, 69, 33]], ["Shahrukh Khan (cricketer)", [8, 70, 33]], ["Vijay Shankar", [8, 71, 33]], ["Dinesh Karthik", [9, 15, 34]]],
      ["Punjab", ["Shubman Gill", [8, 7, 33]], ["Arshdeep Singh", [8, 24, 33]], ["Abhishek Sharma", [8, 25, 33]], ["Prabhsimran Singh", [8, 75, 33]], ["Ramandeep Singh", [8, 82, 33]], ["Nehal Wadhera", [8, 84, 33]], ["Harpreet Brar", [8, 88, 34]], ["Mayank Markande", [8, 89, 34]], ["Sandeep Sharma", [8, 90, 34]]],
      ["Railways", ["Ashutosh Sharma", [8, 77, 33]], ["Murali Kartik", [9, 43, 34]], ["Sanjay Bangar", [9, 44, 34]], ["Karn Sharma", [9, 75, 35]], ["Mithali Raj", [11, 1, 35]], ["Sneh Rana", [11, 11, 36]], ["Poonam Yadav", [11, 17, 36]], ["Punam Raut", [11, 20, 36]], ["Diana Edulji", [11, 22, 36]]],
      ["Haryana", ["Yuzvendra Chahal", [8, 15, 33]], ["Harshal Patel", [8, 36, 33]], ["Rahul Tewatia", [8, 61, 33]], ["Anshul Kamboj", [8, 79, 33]], ["Mohit Sharma", [8, 91, 34]], ["Amit Mishra", [9, 24, 34]], ["Joginder Sharma", [9, 47, 34]], ["Jayant Yadav", [9, 74, 35]], ["Manvinder Bisla", [9, 82, 35]]],
      ["Vidarbha", ["Umesh Yadav", [8, 33, 33]], ["Jitesh Sharma", [8, 68, 33]], ["Faiz Fazal", [9, 65, 34]]],
      ["Uttar Pradesh", ["Kuldeep Yadav", [8, 14, 33]], ["Rinku Singh", [8, 23, 33]], ["Bhuvneshwar Kumar", [8, 28, 33]], ["Dhruv Jurel", [8, 47, 33]], ["Yash Dayal", [8, 67, 33]], ["Vipraj Nigam", [8, 86, 33]], ["Suresh Raina", [9, 11, 34]], ["Mohammad Kaif", [9, 18, 34]], ["R.P. Singh", [9, 21, 34]]],
      ["Bengal", ["Mohammed Shami", [8, 11, 33]], ["Mukesh Kumar", [8, 41, 33]], ["Akash Deep", [8, 66, 33]], ["Abishek Porel", [8, 85, 33]], ["Shahbaz Ahmed", [8, 101, 34]], ["Sourav Ganguly", [9, 3, 34]], ["Wriddhiman Saha", [9, 16, 34]], ["Manoj Tiwary", [9, 35, 34]], ["Ashok Dinda", [9, 36, 34]]],
      ["Saurashtra", ["Ravindra Jadeja", [8, 6, 33]], ["Cheteshwar Pujara", [8, 31, 33]], ["Jaydev Unadkat", [8, 55, 33]], ["Sheldon Jackson", [9, 66, 35]], ["Chetan Sakariya", [9, 77, 35]]],
      ["Baroda", ["Hardik Pandya", [8, 5, 33]], ["Krunal Pandya", [8, 42, 33]], ["Deepak Hooda", [8, 65, 33]], ["Zaheer Khan", [9, 9, 34]], ["Irfan Pathan", [9, 12, 34]], ["Yusuf Pathan", [9, 13, 34]], ["Munaf Patel", [9, 22, 34]], ["Nayan Mongia", [10, 22, 35]], ["Kiran More", [10, 23, 35]]],
      ["Hyderabad", ["Mohammed Siraj", [8, 12, 33]], ["Tilak Varma", [8, 22, 33]], ["V.V.S. Laxman", [9, 5, 34]], ["Pragyan Ojha", [9, 23, 34]], ["Ambati Rayudu", [9, 26, 34]], ["Mohammad Azharuddin", [10, 3, 35]], ["Mansoor Ali Khan Pataudi", [10, 14, 35]], ["Venkatapathy Raju", [10, 35, 35]], ["M.L. Jaisimha", [10, 48, 35]]],
      ["Rajasthan", ["Ravi Bishnoi", [8, 35, 33]], ["Deepak Chahar", [8, 37, 33]], ["Khaleel Ahmed", [8, 56, 33]], ["Mahipal Lomror", [8, 102, 34]], ["Kamlesh Nagarkoti", [9, 79, 35]], ["Salim Durani", [10, 46, 35]]],
      ["Gujarat", ["Jasprit Bumrah", [8, 4, 33]], ["Axar Patel", [8, 16, 33]], ["Urvil Patel", [8, 103, 34]], ["Parthiv Patel", [9, 32, 34]], ["Priyank Panchal", [9, 67, 35]], ["Vinoo Mankad", [10, 55, 35]], ["Jasu Patel", [10, 60, 35]]],
      ["Maharashtra", ["Ruturaj Gaikwad", [8, 21, 33]], ["Rahul Tripathi", [8, 64, 33]], ["Kedar Jadhav", [9, 27, 34]], ["Chandu Borde", [10, 47, 35]], ["Smriti Mandhana", [11, 4, 35]], ["Kiran Navgire", [11, 40, 36]]],
      ["Kerala", ["Sanju Samson", [8, 20, 33]], ["S. Sreesanth", [9, 20, 34]], ["Basil Thampi", [9, 76, 35]], ["Tinu Yohannan", [10, 72, 35]], ["Asha Sobhana", [11, 29, 36]], ["Minnu Mani", [11, 31, 36]]],
      ["Madhya Pradesh", ["Avesh Khan", [8, 40, 33]], ["Rajat Patidar", [8, 49, 33]], ["Venkatesh Iyer", [8, 63, 33]], ["Aniket Verma", [8, 87, 33]], ["Naman Ojha", [9, 60, 34]], ["Ishwar Pandey", [9, 61, 34]], ["Jalaj Saxena", [9, 62, 34]], ["Narendra Hirwani", [10, 34, 35]], ["Rajesh Chauhan", [10, 36, 35]]],
      ["Andhra", ["Nitish Kumar Reddy", [8, 44, 33]], ["Hanuma Vihari", [8, 53, 33]], ["K.S. Bharat", [9, 63, 34]], ["Y. Venugopal Rao", [9, 64, 34]], ["M.S.K. Prasad", [10, 69, 35]], ["Sree Charani", [11, 34, 36]], ["Sabbhineni Meghana", [11, 39, 36]]],
    ] },
  ],
  politics: [
    { relation: "Political figures and parties", rows: [
      ["Mahatma Gandhi", ["Bapu", [47, 2, 50]], ["Father of the Nation", [47, 1, 50]], ["Mahatma", [47, 3, 50]], ["Hind Swaraj", [49, 1, 51]], ["My Experiments…", [49, 2, 51]], ["Do or Die", [45, 2, 50]], ["Young India", [50, 3, 51]]],
      ["Jawaharlal Nehru", ["Chacha", [47, 4, 50]], ["Discovery of India", [49, 3, 51]], ["1st Prime Minister", [60, 1, 56]], ["Glimpses of World…", [49, 4, 51]], ["Toward Freedom", [49, 44, 51]], ["Tryst with Destiny", [45, 9, 50]]],
      ["B. R. Ambedkar", ["Babasaheb", [47, 8, 50]], ["Annihilation of Caste", [49, 5, 51]], ["Drafting Chair", [60, 47, 56]], ["Problem of the Rupee", [49, 6, 51]], ["Castes in India", [104, 6, 69]], ["Mooknayak", [50, 7, 51]]],
      ["Sardar Patel", ["Iron Man of India", [47, 5, 50]], ["Sardar", [47, 6, 50]]],
      ["Subhas C. Bose", ["Netaji", [47, 7, 50]], ["The Indian Struggle", [49, 18, 51]], ["An Indian Pilgrim", [104, 21, 69]]],
      ["Lal Bahadur Shastri", ["Jai Jawan Jai Kisan", [45, 7, 50]], ["2nd Prime Minister", [60, 2, 56]]],
      ["Bal Gangadhar Tilak", ["Lokmanya", [47, 9, 50]], ["Swaraj is my birthright", [45, 1, 50]], ["Gita Rahasya", [49, 16, 51]], ["Kesari", [50, 1, 51]], ["Mahratta", [50, 2, 51]]],
      ["APJ Abdul Kalam", ["Missile Man", [47, 10, 50]], ["Wings of Fire", [49, 13, 51]], ["Ignited Minds", [49, 14, 51]], ["India 2020", [49, 15, 51]], ["Turning Points", [104, 43, 69]]],
      ["Rabindranath Tagore", ["Gurudev", [47, 11, 50]], ["Gitanjali", [49, 7, 51]], ["Gora", [49, 9, 51]], ["Ghare Baire", [104, 11, 69]], ["Nationalism (1917)", [104, 10, 69]]],
      ["Sarojini Naidu", ["Nightingale of India", [47, 16, 50]], ["Golden Threshold", [49, 37, 51]]],
      ["Rajendra Prasad", ["1st President", [60, 15, 56]], ["India Divided", [49, 28, 51]], ["Atmakatha", [104, 58, 69]], ["Bapu ke Kadmon…", [104, 60, 69]]],
      ["Sri Aurobindo", ["The Life Divine", [49, 35, 51]], ["Savitri", [49, 36, 51]], ["Essays on the Gita", [104, 13, 69]]],
      ["Swami Vivekananda", ["Raja Yoga", [104, 14, 69]], ["Karma Yoga", [104, 15, 69]]],
      ["Dadabhai Naoroji", ["Grand Old Man", [48, 3, 50]], ["Rast Goftar", [50, 21, 51]], ["Voice of India", [50, 22, 51]], ["Poverty & Un-British Rule", [49, 20, 51]]],
      ["Bhagat Singh", ["Shaheed-e-Azam", [47, 14, 50]], ["Why I Am an Atheist", [49, 19, 51]]],
      ["C. R. Das", ["Deshbandhu", [48, 1, 50]]],
      ["Lala Lajpat Rai", ["Punjab Kesari", [47, 15, 50]], ["Unhappy India", [49, 21, 51]]],
      ["Jayaprakash Narayan", ["Loknayak", [47, 12, 50]], ["Prison Diary", [49, 40, 51]]],
      ["Maulana Azad", ["India Wins Freedom", [49, 12, 51]], ["Al-Hilal", [50, 9, 51]], ["Ghubar-e-Khatir", [104, 22, 69]]],
      ["Jyotirao Phule", ["Gulamgiri", [49, 23, 51]], ["Shetkaryacha Asud", [104, 16, 69]], ["Sarvajanik Satya…", [104, 17, 69]]],
      ["Indira Gandhi", ["First woman PM", [61, 1, 56]], ["My Truth", [49, 43, 51]]],
      ["Atal Bihari Vajpayee", ["Jai Vigyan slogan", [45, 11, 50]], ["Ekyavan Kavitayen", [104, 52, 69]]],
      ["Ram Manohar Lohia", ["Wheel of History", [49, 41, 51]], ["Guilty Men of India…", [49, 42, 51]]],
      ["Syed Ahmad Khan", ["Asar-us-Sanadid", [104, 84, 69]], ["Causes of the Revolt", [104, 85, 69]]],
      ["BJP", ["Lotus", [62, 2, 57]]],
      ["INC", ["Hand", [62, 1, 57]]],
    ] },
    { relation: "Lok Sabha seats by state", rows: [
      ["Bihar", ["Patna Sahib", [78, 1, 63]], ["Gaya", [78, 5, 63]], ["Purnia", [78, 9, 63]], ["Darbhanga", [78, 2, 63]], ["Muzaffarpur", [78, 3, 63]], ["Bhagalpur", [78, 4, 63]], ["Begusarai", [78, 6, 63]], ["Hajipur", [78, 7, 63]], ["Madhubani", [78, 8, 63]], ["Nalanda", [78, 10, 63]]],
      ["Jharkhand", ["Ranchi", [79, 1, 63]], ["Jamshedpur", [79, 2, 63]], ["Dhanbad", [79, 3, 63]], ["Hazaribagh", [79, 4, 63]], ["Dumka", [79, 5, 63]], ["Giridih", [79, 6, 63]], ["Godda", [79, 7, 63]], ["Palamu", [79, 8, 63]], ["Khunti", [79, 9, 63]], ["Lohardaga", [79, 10, 63]]],
      ["Uttar Pradesh", ["Varanasi", [80, 1, 64]], ["Lucknow", [80, 2, 64]], ["Amethi", [80, 3, 64]], ["Rae Bareli", [80, 4, 64]], ["Gorakhpur", [80, 5, 64]], ["Allahabad", [80, 6, 64]], ["Kanpur", [80, 7, 64]], ["Agra", [80, 8, 64]], ["Mathura", [80, 9, 64]], ["Meerut", [80, 10, 64]]],
      ["Maharashtra", ["Mumbai South", [81, 1, 64]], ["Pune", [81, 3, 64]], ["Nagpur", [81, 4, 64]], ["Thane", [81, 7, 64]], ["Baramati", [81, 5, 64]], ["Mumbai North", [81, 2, 64]], ["Nashik", [81, 6, 64]], ["Kolhapur", [81, 8, 64]], ["Solapur", [81, 9, 64]], ["Satara", [81, 10, 64]]],
      ["West Bengal", ["Kolkata Dakshin", [82, 1, 64]], ["Kolkata Uttar", [82, 2, 64]], ["Howrah", [82, 3, 64]], ["Darjeeling", [82, 4, 64]], ["Diamond Harbour", [82, 5, 64]], ["Jadavpur", [82, 6, 64]], ["Asansol", [82, 7, 64]], ["Dum Dum", [82, 8, 64]], ["Barrackpore", [82, 9, 64]], ["Murshidabad", [82, 10, 64]]],
      ["Tamil Nadu", ["Chennai South", [83, 1, 64]], ["Coimbatore", [83, 4, 64]], ["Madurai", [83, 5, 64]], ["Salem", [83, 7, 64]], ["Thanjavur", [83, 10, 64]], ["Chennai North", [83, 2, 64]], ["Chennai Central", [83, 3, 64]], ["Tiruchirappalli", [83, 6, 64]], ["Tirunelveli", [83, 8, 64]], ["Kanniyakumari", [83, 9, 64]]],
      ["Madhya Pradesh", ["Bhopal", [84, 1, 64]], ["Indore", [84, 2, 64]], ["Gwalior", [84, 3, 64]], ["Jabalpur", [84, 4, 64]], ["Ujjain", [84, 5, 64]], ["Guna", [84, 6, 64]], ["Vidisha", [84, 7, 64]], ["Chhindwara", [84, 8, 64]], ["Khajuraho", [84, 9, 64]], ["Rewa", [84, 10, 64]]],
      ["Karnataka", ["Bangalore South", [85, 1, 64]], ["Bangalore North", [85, 2, 64]], ["Bangalore Central", [85, 3, 64]], ["Bangalore Rural", [85, 4, 64]], ["Mysore", [85, 5, 64]], ["Hassan", [85, 6, 64]], ["Mandya", [85, 7, 64]], ["Shimoga", [85, 8, 64]], ["Bellary", [85, 9, 64]], ["Belgaum", [85, 10, 64]]],
      ["Gujarat", ["Gandhinagar", [86, 1, 64]], ["Ahmedabad East", [86, 2, 64]], ["Ahmedabad West", [86, 3, 64]], ["Vadodara", [86, 4, 64]], ["Surat", [86, 5, 64]], ["Rajkot", [86, 6, 64]], ["Porbandar", [86, 7, 64]], ["Jamnagar", [86, 8, 64]], ["Junagadh", [86, 9, 64]], ["Bhavnagar", [86, 10, 64]]],
      ["Rajasthan", ["Jaipur", [87, 1, 64]], ["Jodhpur", [87, 2, 64]], ["Udaipur", [87, 3, 64]], ["Ajmer", [87, 5, 64]], ["Kota", [87, 4, 64]], ["Bikaner", [87, 6, 64]], ["Alwar", [87, 7, 64]], ["Bharatpur", [87, 8, 64]], ["Chittorgarh", [87, 9, 64]], ["Barmer", [87, 10, 64]]],
      ["Andhra Pradesh", ["Visakhapatnam", [88, 1, 64]], ["Vijayawada", [88, 2, 64]], ["Guntur", [88, 3, 64]], ["Tirupati", [88, 4, 64]], ["Kadapa", [88, 5, 64]], ["Kurnool", [88, 6, 64]], ["Nellore", [88, 7, 64]], ["Anantapur", [88, 8, 64]], ["Rajahmundry", [88, 9, 64]], ["Kakinada", [88, 10, 64]]],
      ["Telangana", ["Hyderabad", [89, 1, 64]], ["Secunderabad", [89, 2, 64]], ["Warangal", [89, 3, 64]], ["Karimnagar", [89, 4, 64]], ["Nizamabad", [89, 5, 64]], ["Medak", [89, 6, 64]], ["Khammam", [89, 7, 64]], ["Nalgonda", [89, 8, 64]], ["Malkajgiri", [89, 9, 64]], ["Adilabad", [89, 10, 64]]],
      ["Odisha", ["Puri", [90, 1, 64]], ["Bhubaneswar", [90, 2, 64]], ["Cuttack", [90, 3, 64]], ["Sambalpur", [90, 4, 64]], ["Balasore", [90, 5, 64]], ["Koraput", [90, 6, 64]], ["Kalahandi", [90, 7, 64]], ["Berhampur", [90, 8, 64]], ["Mayurbhanj", [90, 9, 64]], ["Keonjhar", [90, 10, 64]]],
      ["Kerala", ["Thiruvananthapuram", [91, 1, 64]], ["Wayanad", [91, 2, 64]], ["Ernakulam", [91, 3, 64]], ["Kozhikode", [91, 4, 64]], ["Thrissur", [91, 5, 64]], ["Kannur", [91, 6, 64]], ["Kollam", [91, 7, 64]], ["Kottayam", [91, 8, 64]], ["Alappuzha", [91, 9, 65]], ["Palakkad", [91, 10, 65]]],
      ["Punjab", ["Amritsar", [93, 1, 65]], ["Ludhiana", [93, 2, 65]], ["Jalandhar", [93, 3, 65]], ["Patiala", [93, 4, 65]], ["Bathinda", [93, 5, 65]], ["Gurdaspur", [93, 6, 65]], ["Sangrur", [93, 7, 65]], ["Hoshiarpur", [93, 8, 65]], ["Anandpur Sahib", [93, 9, 65]], ["Firozpur", [93, 10, 65]]],
      ["Chhattisgarh", ["Raipur", [94, 1, 65]], ["Bilaspur", [94, 2, 65]], ["Bastar", [94, 3, 65]], ["Durg", [94, 4, 65]], ["Korba", [94, 5, 65]], ["Rajnandgaon", [94, 6, 65]], ["Sarguja", [94, 7, 65]], ["Raigarh", [94, 8, 65]], ["Kanker", [94, 9, 65]], ["Mahasamund", [94, 10, 65]]],
      ["Haryana", ["Gurgaon", [95, 1, 65]], ["Faridabad", [95, 2, 65]], ["Rohtak", [95, 3, 65]], ["Karnal", [95, 4, 65]], ["Ambala", [95, 5, 65]], ["Hisar", [95, 6, 65]], ["Sirsa", [95, 7, 65]], ["Sonipat", [95, 8, 65]], ["Kurukshetra", [95, 9, 65]]],
    ] },
    { relation: "Offices and movements", rows: [
      ["Prime Ministers", ["Nehru", [58, 1, 54]], ["Shastri", [58, 1, 54], ["Railway Ministers"]], ["Indira", [58, 1, 54]], ["Rajiv", [58, 1, 54]], ["Atal", [58, 1, 54], ["Janata Founders"]], ["Manmohan", [58, 1, 54], ["Finance Ministers", "RBI Governors"]], ["Modi", [58, 1, 54]], ["Morarji", [58, 1, 54], ["Finance Ministers", "Janata Founders"]], ["Charan Singh", [58, 1, 54], ["Janata Founders"]]],
      ["Presidents", ["Rajendra Prasad", [58, 2, 54]], ["Radhakrishnan", [58, 2, 54], ["Vice Presidents"]], ["Zakir Husain", [58, 2, 54], ["Vice Presidents"]], ["Kalam", [58, 2, 54]], ["Pratibha Patil", [58, 2, 54]], ["Pranab", [58, 2, 54], ["Finance Ministers"]], ["VV Giri", [58, 2, 54], ["Vice Presidents"]], ["Sanjiva Reddy", [58, 2, 54]], ["Zail Singh", [58, 2, 54]]],
      ["Vice Presidents", ["Hamid Ansari", [59, 1, 55]], ["Venkaiah Naidu", [59, 1, 55]], ["Dhankhar", [59, 1, 55]], ["Krishan Kant", [59, 1, 55]], ["GS Pathak", [59, 1, 55]], ["Radhakrishnan", [59, 1, 55], ["Presidents"]], ["Zakir Husain", [59, 1, 55], ["Presidents"]], ["VV Giri", [59, 1, 55], ["Presidents"]], ["BD Jatti", [59, 1, 55]]],
      ["Finance Ministers", ["Nirmala Sitharaman", [99, 51, 67], ["Defence Ministers"]], ["Arun Jaitley", [99, 51, 67]], ["Chidambaram", [99, 51, 67]], ["Yashwant Sinha", [99, 51, 67]], ["CD Deshmukh", [99, 51, 67], ["RBI Governors"]], ["John Mathai", [99, 51, 67], ["Railway Ministers"]], ["TT Krishnamachari", [99, 51, 67]], ["Morarji", [99, 51, 67], ["Janata Founders", "Prime Ministers"]], ["YB Chavan", [99, 51, 67], ["Defence Ministers"]]],
      ["RBI Governors", ["Raghuram Rajan", [99, 57, 67]], ["Urjit Patel", [99, 57, 67]], ["Shaktikanta Das", [99, 57, 67]], ["Bimal Jalan", [99, 57, 67]], ["D Subbarao", [99, 57, 67]], ["CD Deshmukh", [99, 57, 67], ["Finance Ministers"]], ["IG Patel", [99, 57, 67]], ["Manmohan", [99, 57, 67], ["Finance Ministers", "Prime Ministers"]], ["C Rangarajan", [99, 57, 67]]],
      ["Railway Ministers", ["Mamata", [99, 55, 67]], ["Lalu", [99, 55, 67]], ["Nitish", [99, 55, 67]], ["Piyush Goyal", [99, 55, 67]], ["Ashwini Vaishnaw", [99, 55, 67]], ["John Mathai", [99, 55, 67], ["Finance Ministers"]], ["Shastri", [99, 55, 67], ["Prime Ministers"]], ["Jagjivan Ram", [99, 55, 67], ["Defence Ministers", "Janata Founders"]], ["Madhu Dandavate", [99, 55, 67]]],
      ["Defence Ministers", ["Parrikar", [99, 53, 67]], ["Rajnath", [99, 53, 67]], ["AK Antony", [99, 53, 67]], ["George Fernandes", [99, 53, 67], ["Railway Ministers"]], ["Baldev Singh", [99, 53, 67]], ["VK Krishna Menon", [99, 53, 67]], ["YB Chavan", [99, 53, 67], ["Finance Ministers"]], ["Swaran Singh", [99, 53, 67]], ["Jagjivan Ram", [99, 53, 67], ["Janata Founders", "Railway Ministers"]]],
      ["Chief Justices", ["HJ Kania", [99, 56, 67]], ["JS Verma", [99, 56, 67]], ["Ranjan Gogoi", [99, 56, 67]], ["DY Chandrachud", [99, 56, 67]], ["Sanjiv Khanna", [99, 56, 67]], ["MC Mahajan", [99, 56, 67]], ["PN Bhagwati", [99, 56, 67]], ["YV Chandrachud", [99, 56, 67]], ["AM Ahmadi", [99, 56, 67]]],
      ["Army Chiefs", ["Cariappa", [99, 58, 67]], ["Thimayya", [99, 58, 67]], ["Manekshaw", [99, 58, 67]], ["Sundarji", [99, 58, 67]], ["Bipin Rawat", [99, 58, 67]], ["VK Singh", [99, 58, 67]]],
      ["Janata Founders", ["JP", [99, 43, 67]], ["Morarji", [99, 43, 67], ["Finance Ministers", "Prime Ministers"]], ["Charan Singh", [99, 43, 67], ["Prime Ministers"]], ["Jagjivan Ram", [99, 43, 67], ["Defence Ministers", "Railway Ministers"]], ["Madhu Limaye", [99, 43, 67]], ["Atal", [99, 43, 67], ["Prime Ministers"]], ["Chandra Shekhar", [99, 43, 67], ["Prime Ministers"]]],
      ["Ghadar Leaders", ["Lala Har Dayal", [99, 28, 66]], ["Sohan Singh Bhakna", [99, 28, 66]], ["Kartar Singh Sarabha", [99, 28, 66]], ["Taraknath Das", [99, 28, 66]], ["Baba Gurdit Singh", [99, 28, 66]]],
      ["Swaraj Party", ["CR Das", [99, 34, 67]], ["Motilal", [99, 34, 67]], ["Vithalbhai Patel", [99, 34, 67]], ["NC Kelkar", [99, 34, 67]]],
      ["INA Officers", ["Lakshmi Sahgal", [99, 33, 67]], ["Shah Nawaz Khan", [99, 33, 67]], ["Prem Sahgal", [99, 33, 67]], ["Mohan Singh", [99, 33, 67]], ["Abid Hasan", [99, 33, 67]]],
    ] },
  ],
};

// The cards use short labels. Captions can use the full names and titles from the same bank.
const fullNames = {
  SRK: "Shah Rukh Khan",
  Ayushmann: "Ayushmann Khurrana",
  "S. L. Bhansali": "Sanjay Leela Bhansali",
  RR: "Rajasthan Royals",
  CSK: "Chennai Super Kings",
  KKR: "Kolkata Knight Riders",
  MI: "Mumbai Indians",
  SRH: "Sunrisers Hyderabad",
  GT: "Gujarat Titans",
  RCB: "Royal Challengers Bengaluru",
  "MI Women": "Mumbai Indians",
  "RCB Women": "Royal Challengers Bengaluru",
};

const fullTitles = {
  Darr: "Darr (1993)",
  DDLJ: "Dilwale Dulhania Le Jayenge",
  YJHD: "Yeh Jawaani Hai Deewani",
  HAHK: "Hum Aapke Hain Koun",
  KKHH: "Kuch Kuch Hota Hai",
  HDDCS: "Hum Dil De Chuke Sanam",
  K3G: "Kabhi Khushi Kabhie Gham",
  KANK: "Kabhi Alvida Naa Kehna",
  DTPH: "Dil To Pagal Hai",
  ZNMD: "Zindagi Na Milegi Dobara",
  "83 (film)": "83 (2021)",
  "Lage Raho Munna…": "Lage Raho Munna Bhai",
  "Jis Desh Mein…": "Jis Desh Mein Ganga Behti Hai",
  "Saajan Chale…": "Saajan Chale Sasural",
  "Sonu Ke Titu Ki…": "Sonu Ke Titu Ki Sweety",
  "Pyaar To Hona…": "Pyaar To Hona Hi Tha",
  "Rocky Aur Rani…": "Rocky Aur Rani Kii Prem Kahaani",
  "Ajeeb Dastan": "Ajeeb Dastan Hai Yeh",
  "Pyar Kiya To…": "Pyar Kiya To Darna Kya",
  "Abhi Mujh Mein…": "Abhi Mujh Mein Kahin",
  "My Experiments…": "My Experiments with Truth",
  "Discovery of India": "The Discovery of India",
  "Glimpses of World…": "Glimpses of World History",
  "Problem of the Rupee": "The Problem of the Rupee",
  "Golden Threshold": "The Golden Threshold",
  "Bapu ke Kadmon…": "Bapu ke Kadmon Mein",
  "Poverty & Un-British Rule": "Poverty and Un-British Rule in India",
  "Sarvajanik Satya…": "Sarvajanik Satya Dharma",
  "Ekyavan Kavitayen": "Meri Ekyavan Kavitayen",
  "Guilty Men of India…": "Guilty Men of India's Partition",
  "Causes of the Revolt": "Causes of the Indian Revolt",
};

// Individual achievements need verbs that cannot be inferred from their short labels.
const cricketFeats = {
  "264 in an ODI": "scored 264 in a one-day international",
  "3 ODI double tons": "scored three double centuries in one-day internationals",
  "5 tons in a WC": "scored five centuries in one World Cup",
  "127 at The Oval": "scored 127 at The Oval in 2021",
  "2011 winning six": "hit the winning six in the 2011 World Cup final",
  "Helicopter shot": "is known for the helicopter shot",
  "183* ODI best": "scored an ODI best of 183 not out",
  "2011 final MVP": "was Player of the Match in the 2011 World Cup final",
  "First CSK captain": "was the first captain of Chennai Super Kings",
  "50th ODI ton": "reached 50 centuries in one-day internationals",
  "973 in one IPL": "scored 973 runs in one IPL season",
  "765 in a WC": "scored 765 runs in one World Cup",
  "82* at MCG": "scored 82 not out against Pakistan in Melbourne in 2022",
  "100 intl. tons": "scored 100 international centuries",
  "1st men’s ODI 200": "scored the first double century in a men's one-day international",
  "241* at Sydney": "scored 241 not out in Sydney in 2004",
  "First athlete Ratna": "was the first sportsperson to receive the Bharat Ratna",
  "Most Test balls": "faced more balls than any other batter in Test cricket",
  "180 at Eden": "scored 180 at Eden Gardens in 2001",
  "233 at Adelaide": "scored 233 at Adelaide in 2003",
  "Coach 2021–24": "coached India from 2021 to 2024",
  "First KKR captain": "was the first captain of Kolkata Knight Riders",
  "Lord’s shirt wave": "waved his shirt from the Lord's balcony at the 2002 NatWest final",
  "183 at Taunton": "scored 183 against Sri Lanka at Taunton in 1999",
  "1996 Lord’s debut ton": "scored a century on Test debut at Lord's in 1996",
  "10 in an innings": "took all 10 wickets in a Test innings",
  "1st Indian 500 wkts": "was the first Indian bowler to take 500 Test wickets",
  "Broken-jaw spell": "bowled with a broken jaw in Antigua in 2002",
  "1st Indian Test 300": "scored India's first Test triple century",
  "219 at Indore": "scored 219 against West Indies at Indore in 2011",
  "Multan triple ton": "scored a triple century at Multan in 2004",
  "First T20I captain": "was India's first T20 international captain",
  "1st Indian Test hat-trick": "took India's first Test hat-trick",
  "13 wickets at Eden": "took 13 wickets in a Test at Eden Gardens in 2001",
  "175* in 1983": "scored 175 not out for India in 1983",
  "1st Indian 400 wkts": "was the first Indian bowler to take 400 Test wickets",
  "Natraj shot": "is known for the Natraj shot",
  "Viv Richards catch": "took a running catch to dismiss Viv Richards at Lord's in 1983",
  "1st Test 10,000": "was the first batter to score 10,000 Test runs",
  "774 in debut series": "scored 774 runs in his debut Test series",
  "221 at The Oval": "scored 221 at The Oval in 1979",
  "1st Indian 100 Tests": "was the first Indian to play 100 Tests",
  "281 after follow-on": "scored 281 after India followed on",
  "First Deccan captain": "was the first captain of Deccan Chargers",
  "6 sixes in a T20I": "hit six sixes in one T20 international over",
  "12-ball T20I fifty": "scored a 12-ball fifty in a T20 international",
  "70 off 30 vs AUS": "scored 70 off 30 balls against Australia in Durban in 2007",
  "500th at Rajkot": "took his 500th Test wicket at Rajkot",
  "Most India Test POTS": "won the most Player of the Series awards in Tests for India",
  "89* at the Gabba": "scored an unbeaten 89 to win at the Gabba",
  "Fastest India Test 50": "scored India's fastest Test fifty",
  "35 off a Test over": "was batting when a single Test over yielded 35 runs",
  "Jamaica hat-trick": "took a Test hat-trick in Jamaica",
  "6/19 at The Oval": "took 6 for 19 in an ODI at The Oval",
  "7 in 2023 WC semi": "took seven wickets in the 2023 World Cup semi-final",
  "2019 WC hat-trick": "took a hat-trick at the 2019 World Cup",
  "2021 Lord’s stand": "shared an unbeaten stand with Bumrah at Lord's in 2021",
  "6/21 in Asia final": "took 6 for 21 in an Asia Cup final",
  "5 wkts at Gabba": "took five wickets in the 2021 Test at the Gabba",
  "6/15 at Cape Town": "took 6 for 15 before lunch at Cape Town in 2024",
  "First-over hat-trick": "took a hat-trick in the opening over of a Test",
  "3/16 in 2007 final": "took 3 for 16 in the 2007 T20 World Cup final",
  "1st India T20I ton": "scored India's first T20 international century",
  "1st India all-format ton": "was the first Indian to score a century in all three formats",
  "13-ball IPL fifty": "scored an IPL fifty off just 13 balls",
  "214* at Rajkot": "scored 214 not out at Rajkot in 2024",
  "Youngest ODI 200": "became the youngest batter to score an ODI double century",
  "208 at Hyderabad": "scored 208 against New Zealand at Hyderabad in 2023",
  "First India W 10k": "was the first Indian woman to score 10,000 international runs",
  "2017 India W skipper": "captained India at the 2017 Women's World Cup",
  "200 times W captain": "was credited in the bank with captaining India in 200 internationals",
  "171* in a WC semi": "scored 171 not out in a World Cup semi-final",
  "First India W T20I ton": "was the first Indian woman to score a T20 international century",
  "2025 W WC captain": "captained India to the 2025 Women's World Cup title",
  "Youngest India debut": "made her international debut as a teenager",
  "2025 W final MVP": "was Player of the Match in the 2025 Women's World Cup final",
  "Most W ODI wickets": "took the most wickets in women's one-day internationals",
  "5 sixes in IPL chase": "hit five sixes in the last over of an IPL chase",
};

const tournaments = {
  IPL: "IPL",
  "ODI WC": "ODI World Cup",
  "T20 WC": "T20 World Cup",
  CT: "Champions Trophy",
  WTC: "World Test Championship",
  "Asia Cup": "Asia Cup",
  "Women’s WC": "Women's World Cup",
  WPL: "Women's Premier League",
};

const publicRoles = {
  "Prime Ministers": "served as Prime Minister of India",
  Presidents: "served as President of India",
  "Vice Presidents": "served as Vice President of India",
  "Finance Ministers": "served as India's finance minister",
  "RBI Governors": "served as Governor of the Reserve Bank of India",
  "Railway Ministers": "served as India's railway minister",
  "Defence Ministers": "served as India's defence minister",
  "Chief Justices": "served as Chief Justice of India",
  "Army Chiefs": "led the Indian Army",
  "Janata Founders": "helped form the Janata Party",
  "Ghadar Leaders": "was associated with the Ghadar movement",
  "Swaraj Party": "was a leader of the Swaraj Party",
  "INA Officers": "was an officer in the Indian National Army",
};

const politicalStatements = {
  "Swaraj is my birthright": 'said “Swaraj is my birthright and I shall have it”',
  "Do or Die": 'called for “Do or Die”',
  "Jai Jawan Jai Kisan": 'gave the slogan “Jai Jawan Jai Kisan”',
  "Tryst with Destiny": 'gave the speech “Tryst with Destiny”',
  "Jai Vigyan slogan": 'gave the slogan “Jai Jawan Jai Kisan Jai Vigyan”',
  "1st Prime Minister": "was India's first prime minister",
  "2nd Prime Minister": "was India's second prime minister",
  "1st President": "was India's first president",
  "First woman PM": "was India's first woman prime minister",
  "Drafting Chair": "chaired the Drafting Committee",
};

function describePoliticalFigure(answer, label, section) {
  switch (section) {
    case 45:
    case 60:
    case 61: return `${answer} ${politicalStatements[label]}.`;
    case 47:
    case 48: return `${answer} was known as ${label}.`;
    case 49:
    case 104: return `${answer} wrote ${fullTitles[label] ?? label}.`;
    case 50: return `${label} was a publication associated with ${answer}.`;
    case 62: return `The ${label.toLowerCase()} is the ${answer}'s election symbol.`;
  }
  throw new Error(`Missing caption for ${answer} and ${label}`);
}

function describeFact(relation, answer, label, section) {
  const name = fullNames[answer] ?? answer;
  const title = fullTitles[label] ?? label;
  switch (relation) {
    case "Films by actor and songs by singer":
      if (answer === "Lata Mangeshkar") return `${name} sang ${title}.`;
      // The opening board combines two Bollywood relations.
      return `${name} starred in ${title}.`;
    case "Films by actor":
    case "Films by actress": return `${name} appeared in ${title}.`;
    case "Films by director": return `${name} directed ${title}.`;
    case "Songs by singer": return `${name} sang ${title}.`;
    case "Players, nicknames and feats":
      if (section >= 8 && section <= 11) return `${name} is known as ${label}.`;
      if (label.startsWith("Jersey ")) return `${name} wore jersey number ${label.slice(7)}.`;
      return `${name} ${cricketFeats[label]}.`;
    case "Tournament champions": {
      const year = label.slice(0, 4);
      const tournament = tournaments[label.slice(5, -4)];
      return `${name} won the ${year} ${tournament}.`;
    }
    case "Players by domestic team": return `${label} played domestic cricket for ${answer}.`;
    case "Political figures and parties": return describePoliticalFigure(answer, label, section);
    case "Lok Sabha seats by state": return `${label} is a Lok Sabha constituency in ${answer}.`;
    case "Offices and movements": return `${label} ${publicRoles[answer]}.`;
  }
  throw new Error(`Missing caption for ${answer} and ${label}`);
}

// Layouts all total 25 tiles, counting the answer for each group.
const legacyLayouts = [
  [1, 5, 3, 2, 1, 1, 1, 1, 1],
  [1, 4, 3, 3, 1, 1, 1, 1, 1],
  [1, 5, 4, 3, 1, 1, 1, 1],
  [1, 5, 4, 2, 2, 1, 1, 1],
  [1, 4, 2, 2, 2, 2, 2, 2],
  [1, 4, 3, 1, 1, 1, 1, 1, 1, 1],
];

const LEVEL_COUNT = 1000;
const OPENING_LEVELS = 20;
const boardSeeds = { bollywood: 64, cricket: 66, politics: 68 };
const legacyPlans = new Map();
const latestPlans = new Map();
const labelKey = (text) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

function shuffled(source, random) {
  const copy = [...source];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(random() * (index + 1));
    [copy[index], copy[pick]] = [copy[pick], copy[index]];
  }
  return copy;
}

function seededRandom(seed) {
  let next = seed;
  return () => {
    next = (Math.imul(next, 1664525) + 1013904223) >>> 0;
    return next / 4294967296;
  };
}

function chooseBoard({ rows, relation }, layout, random) {
  const candidates = shuffled(rows, random);
  const slots = [...layout.keys()].sort((first, second) => layout[second] - layout[first]);
  const labels = new Set();
  const answers = new Set();
  const blockedAnswers = new Set();
  const result = [];

  for (const slot of slots) {
    const count = layout[slot];
    for (const [answer, ...facts] of candidates) {
      if (facts.length < count || labels.has(labelKey(answer)) || blockedAnswers.has(answer)) continue;
      const options = shuffled(facts, random).filter(([clue, , avoid = []]) => (
        !labels.has(labelKey(clue)) && !avoid.some((other) => answers.has(other))
      ));
      if (options.length < count) continue;

      const clues = options.slice(0, count);
      result[slot] = [answer, ...clues];
      answers.add(answer);
      labels.add(labelKey(answer));
      for (const [clue, , avoid = []] of clues) {
        labels.add(labelKey(clue));
        for (const other of avoid) blockedAnswers.add(other);
      }
      break;
    }
    if (!result[slot]) return null;
  }
  return { groups: result, relation };
}

function composition(groups) {
  return JSON.stringify(groups.flatMap(([answer, ...clues]) => [
    labelKey(answer), ...clues.map(([label]) => labelKey(label)),
  ]).sort());
}

function distinctBoard(theme, layout, random, seen, topic, level) {
  for (let attempts = 0; attempts < 200; attempts += 1) {
    const board = chooseBoard(theme, layout, random);
    if (!board) continue;
    const key = composition(board.groups);
    if (seen.has(key)) continue;
    seen.add(key);
    return board;
  }
  throw new Error(`Unable to build ${topic} level ${level}`);
}

function legacyCampaign(topic) {
  const themes = banks[topic];
  const random = seededRandom(boardSeeds[topic]);
  const opening = starters[topic];
  const openingTheme = topic === "bollywood" ? "Films by actor and songs by singer" : themes[0].relation;
  const boards = [{ groups: opening, relation: openingTheme }];
  const seen = new Set([composition(opening)]);

  return (level) => {
    while (boards.length < level) {
      const index = boards.length - 1;
      const theme = themes[index % themes.length];
      const layout = legacyLayouts[Math.floor(index / themes.length) % legacyLayouts.length];
      boards.push(distinctBoard(theme, layout, random, seen, topic, index + 2));
    }
    return boards[level - 1];
  };
}

export function minimumFamily(level) {
  if (level > 200) return 5;
  if (level > 50) return 4;
  return level > OPENING_LEVELS ? 3 : 2;
}

// After the opening levels every printed family goes on the board intact.
// These are clue counts. At the highest tier four families fill 20–23 slots.
function latestLayouts(level) {
  const minimum = minimumFamily(level);
  if (minimum === 3) return [[2, 2, 2, 2, 3, 3], [2, 2, 2, 4, 5], [2, 3, 3, 3, 4], [2, 2, 3, 3, 5]];
  if (minimum === 4) return [[3, 3, 3, 3, 3], [3, 3, 5, 5], [3, 4, 4, 5], [4, 4, 4, 4]];
  const sixCardFamilies = Math.floor((level - 1) / 250);
  return [Array.from({ length: 4 }, (_, family) => family < sixCardFamilies ? 5 : 4)];
}

function unambiguousTheme({ rows, relation }) {
  const answerKeys = new Set(rows.map(([answer]) => labelKey(answer)));
  const clueCounts = new Map();
  for (const [, ...entries] of rows) {
    for (const [label] of entries) {
      const key = labelKey(label);
      clueCounts.set(key, (clueCounts.get(key) ?? 0) + 1);
    }
  }
  // Use uniquely attributed clues within the theme and honor known alternatives in the source bank.
  const unique = ([label, , avoid]) => {
    const key = labelKey(label);
    return !avoid?.length && !answerKeys.has(key) && clueCounts.get(key) === 1;
  };
  return { relation, rows: rows.map(([answer, ...entries]) => [answer, ...entries.filter(unique)]) };
}

function legacyPlan(topic) {
  if (!legacyPlans.has(topic)) legacyPlans.set(topic, legacyCampaign(topic));
  return legacyPlans.get(topic);
}

function latestCampaign(topic) {
  const themes = banks[topic].map(unambiguousTheme);
  const random = seededRandom(boardSeeds[topic] + LEVEL_COUNT);
  const opening = legacyPlan(topic);
  const seen = new Set(Array.from({ length: OPENING_LEVELS }, (_, index) => composition(opening(index + 1).groups)));
  const boards = [];

  return (level) => {
    while (boards.length < level - OPENING_LEVELS) {
      const index = boards.length;
      const number = OPENING_LEVELS + index + 1;
      const theme = themes[index % themes.length];
      const choices = latestLayouts(number);
      const layout = choices[Math.floor(index / themes.length) % choices.length];
      boards.push(distinctBoard(theme, layout, random, seen, topic, number));
    }
    return boards[level - OPENING_LEVELS - 1];
  };
}

function validateLookup(topic, level) {
  if (typeof topic !== "string" || !Object.hasOwn(banks, topic)) throw new RangeError("Unknown match topic");
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) {
    throw new RangeError("Level number must be between 1 and 1000");
  }
}

function materialize({ groups, relation }) {
  return groups.map(([answer, ...entries]) => ({
    answer,
    clues: entries.map(([label]) => label),
    relation,
    sources: entries.map(([, [section, row, page]]) => ({ section, row, page })),
    facts: entries.map(([label, [section]]) => describeFact(relation, answer, label, section)),
  }));
}

export function getLegacyGroups(topic, level) {
  validateLookup(topic, level);
  return materialize(legacyPlan(topic)(level));
}

export function getGroups(topic, level) {
  validateLookup(topic, level);
  if (level <= OPENING_LEVELS) return materialize(legacyPlan(topic)(level));
  if (!latestPlans.has(topic)) latestPlans.set(topic, latestCampaign(topic));
  return materialize(latestPlans.get(topic)(level));
}
