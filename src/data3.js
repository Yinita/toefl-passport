/* ---------- Build a Sentence (d = extra word that does not belong) ---------- */
DATA.bas = {
n:[
 {p:"Did you finish the lab report?", a:"I still need to add the results section."},
 {p:"Where is the career fair this year?", a:"It will be held in the student center."},
 {p:"Why were you late to class?", a:"The bus that I usually take did not come."},
 {p:"Could you tell me when the library closes?", a:"I think it closes at ten on weekdays."},
 {p:"What did the professor want to know?", a:"She wanted to know whether we had any questions."},
 {p:"Have you decided on your major?", a:"I am thinking about studying environmental science."},
 {p:"Is the workshop open to everyone?", a:"Only students who registered online can attend."},
 {p:"What did your advisor ask you?", a:"He asked me which courses I planned to take."},
 {p:"How was the field trip?", a:"It was much more interesting than I had expected."},
 {p:"Do you know where the meeting is?", a:"Nobody has told me where it will take place."}
],
h:[
 {p:"Why did you change your research topic?", a:"My advisor suggested that I focus on a narrower question."},
 {p:"Can you explain what the lecture was about?", a:"It covered the reasons why some languages disappear."},
 {p:"Is the new dorm close to campus?", a:"It is not as close as the one I lived in last year."},
 {p:"Did you enjoy the guest speaker?", a:"I wish she had spent more time on her own research."},
 {p:"How do I get to the art building?", a:"Walk past the fountain and turn left at the library."},
 {p:"What was wrong with your experiment?", a:"The samples had been stored at the wrong temperature."},
 {p:"Have you found a place to live yet?", a:"I have been looking for weeks without any luck."},
 {p:"What does the scholarship require?", a:"Applicants must explain how they would use the funds."}
],
x:[
 {p:"Why was the meeting postponed?", a:"Several members could not attend because of a conference.", d:"although"},
 {p:"What did the committee decide?", a:"They have not announced which proposal will receive funding.", d:"whom"},
 {p:"Do you know why the bridge closed?", a:"Engineers discovered cracks that had gone unnoticed for years.", d:"what"},
 {p:"How did the study measure stress?", a:"Participants wore devices that recorded their heart rate overnight.", d:"whose"},
 {p:"What surprised you about the results?", a:"Few of the students who took the course felt more confident.", d:"little"},
 {p:"Is the lab still accepting volunteers?", a:"Only those who have completed the safety training may participate.", d:"which"},
 {p:"Why do you prefer that textbook?", a:"Its explanations are clearer than any I have read before.", d:"more"},
 {p:"What should I bring to the interview?", a:"Bring a copy of the paper you would like to discuss.", d:"whom"}
]};

/* ---------- Write an Email ---------- */
DATA.eml = {
n:[
 {to:"Alex", sit:"You borrowed a textbook from your classmate Alex, but you accidentally spilled coffee on it.", tasks:["Explain what happened","Apologize and offer a solution","Ask when you can meet to return the book"]},
 {to:"Jordan", sit:"You want to join the university photography club, but the club’s weekly meeting is at the same time as one of your classes. Jordan is the club president.", tasks:["Introduce yourself and your interest in photography","Explain your schedule problem","Ask whether there are other ways to take part"]}
],
h:[
 {to:"Dr. Patel", sit:"Your professor, Dr. Patel, requires the final presentation to be done in groups. One member of your group has not replied to any messages for two weeks.", tasks:["Describe the situation","Explain what your group has already tried","Suggest a possible solution"]},
 {to:"Ms. Rivera", sit:"You attended a workshop organized by the campus career center, but it was not what you expected. Ms. Rivera organized the workshop.", tasks:["Mention something useful you learned","Explain what you found disappointing","Recommend a change for future workshops"]}
],
x:[
 {to:"Mr. Collins", sit:"Your apartment building plans to raise rent by 15% next semester, citing “improved facilities,” but residents have seen no improvements. You are writing to the building manager, Mr. Collins, on behalf of several residents.", tasks:["Express the residents’ concerns politely but firmly","Give specific examples to support your position","Propose a reasonable course of action"]},
 {to:"Professor Kim", sit:"Professor Kim selected you as a research assistant for next summer, but you have just been offered a paid internship at a company for the same period.", tasks:["Thank the professor for the opportunity","Explain your dilemma honestly","Ask whether a flexible arrangement might be possible"]}
]};

/* ---------- Write for an Academic Discussion ---------- */
DATA.acd = {
n:[
 {course:"Education", prof:"This week we’re discussing homework. Some educators believe elementary school students should receive homework every day, while others think homework should be eliminated at that age. What is your opinion, and why?",
  s1:["Maria","I think daily homework is important. It teaches children responsibility and helps parents see what their kids are learning in school."],
  s2:["Kevin","I disagree. Young children already spend six or seven hours in school. They need time to play and rest, which is also important for their development."]},
 {course:"Urban Studies", prof:"Many cities are trying to reduce traffic. Which do you think is more effective: making public transportation free, or charging drivers a fee to enter the city center? Explain why.",
  s1:["Ahmed","Free public transportation is the better choice. If buses and trains cost nothing, many people will leave their cars at home."],
  s2:["Lena","I think charging drivers works better. Free buses won’t help if the service is slow, but a fee immediately makes people think twice before driving."]}
],
h:[
 {course:"Business", prof:"Some companies have adopted a four-day work week, with employees working the same total hours or slightly fewer. Do you think this model benefits companies as well as employees? Why or why not?",
  s1:["Daniel","Yes. Studies show that rested employees are more productive, so companies don’t really lose anything."],
  s2:["Priya","I’m less sure. A four-day week may work for office jobs, but customers in many industries expect service five or more days a week."]},
 {course:"Sociology", prof:"Social media allows people to keep in touch with large numbers of friends. Some sociologists argue that this has weakened the quality of our closest relationships. Do you agree? Why or why not?",
  s1:["Tom","I agree. People spend so much time scrolling that they have less time for deep conversations."],
  s2:["Yuki","I don’t think so. Social media helps me stay close to friends who moved abroad. Without it, those friendships would have faded."]}
],
x:[
 {course:"Public Policy", prof:"Governments sometimes fund ambitious scientific projects, such as space exploration, whose practical benefits are uncertain and may take decades to appear. Critics argue the money would be better spent on immediate social needs. Under what circumstances, if any, is such spending justified?",
  s1:["Elena","Long-term research has produced many unexpected benefits, from GPS to medical imaging. Cutting it to solve today’s problems would hurt future generations."],
  s2:["Marcus","That argument assumes the benefits will appear. When people lack basic healthcare, it’s hard to justify spending billions on missions whose payoff is speculative."]},
 {course:"Environmental Science", prof:"Some conservationists support “de-extinction,” using genetic technology to bring back extinct species such as the woolly mammoth. Others think resources should go to protecting species that are endangered now. Which approach should receive priority, and why?",
  s1:["Sofia","Protecting existing species is clearly the priority. De-extinction is expensive, and we can’t even guarantee the revived animals would survive in today’s ecosystems."],
  s2:["Liam","I see it differently. The technology developed for de-extinction could also help save endangered species, for example by increasing genetic diversity in small populations."]}
]};

/* ---------- Listen and Repeat: 7 sentences per scene, short to long ---------- */
DATA.rep = {
n:[
 {pic:"🔬", place:"科学楼导览", who:"导览员带新生参观", lines:[
  "Welcome to the science building.",
  "The chemistry labs are upstairs.",
  "Please sign in at the front desk first.",
  "Safety glasses must be worn in every lab.",
  "The computer room stays open until midnight during exam week.",
  "If you need a quiet place to study, try the reading room on the third floor.",
  "Students who want to use the equipment after hours must complete a short online training course."]},
 {pic:"📚", place:"图书馆入馆说明", who:"图书管理员介绍规则", lines:[
  "Welcome to the main library.",
  "Group study rooms are on this floor.",
  "You can borrow up to ten books at a time.",
  "Laptops can be checked out at the service desk.",
  "Please keep your voice down in the silent study area.",
  "Books that are returned late will be charged a small fee each day.",
  "If you can’t find a book on the shelf, ask a librarian to request it from another campus."]},
 {pic:"🔑", place:"宿舍入住", who:"宿管助理给新生说明", lines:[
  "Hi, I’m your resident assistant.",
  "Your room key is in this envelope.",
  "The laundry room is in the basement.",
  "Quiet hours begin at eleven on weeknights.",
  "Please report any broken furniture within the first week.",
  "There’s a floor meeting tonight so everyone can get to know each other.",
  "If you lock yourself out of your room late at night, call the number posted next to the elevator."]},
 {pic:"🩺", place:"校医院前台", who:"工作人员解释就诊流程", lines:[
  "Please take a number.",
  "A nurse will call you shortly.",
  "Bring your student card to every visit.",
  "Most appointments can be booked through the app.",
  "The pharmacy on the first floor closes at six.",
  "If you have a fever, please wear a mask while you wait.",
  "Students who need a note for missing class should ask for one before they leave the clinic."]}
],
h:[
 {pic:"🐢", place:"动物园爬行馆", who:"饲养员给游客讲解", lines:[
  "This is the reptile house.",
  "Please don’t tap on the glass.",
  "The turtles are fed every afternoon at three.",
  "Most of these snakes came from rescue centers.",
  "Our oldest tortoise is more than eighty years old.",
  "Visitors can watch the keepers prepare the animals’ meals through this window.",
  "If you would like to help protect these animals, you can join our volunteer program at the main entrance."]},
 {pic:"🖼️", place:"美术馆参观", who:"讲解员带团参观", lines:[
  "Let’s start in the main gallery.",
  "Photos are allowed without flash.",
  "This painting was finished in eighteen ninety.",
  "The artist used only three colors in this piece.",
  "Our sculpture garden is just outside those glass doors.",
  "Many of the works in this room were donated by local families.",
  "Before you leave, visit the gift shop, where all profits support art classes for children."]},
 {pic:"🏋️", place:"学校健身中心", who:"前台员工介绍规则", lines:[
  "Welcome to the recreation center.",
  "Lockers are available on a daily basis.",
  "Please wipe down the machines after each use.",
  "Group fitness classes require advance registration online.",
  "The climbing wall is open only when a trained supervisor is present.",
  "Students may bring one guest per visit, but guests must show a photo ID at the desk.",
  "If you would like a personalized training plan, you can schedule a free consultation with one of our coaches."]},
 {pic:"🌿", place:"植物园温室", who:"园艺师带参观", lines:[
  "This is the tropical greenhouse.",
  "Please stay on the marked paths.",
  "The temperature here is kept above twenty-five degrees.",
  "Many of these plants were collected during research trips.",
  "The large orchid near the pond blooms only once every few years.",
  "Our volunteers are happy to answer questions about any of the species you see today.",
  "Before you leave, remember that removing seeds or cuttings from the collection is strictly prohibited."]}
],
x:[
 {pic:"🧠", place:"神经科学实验室", who:"实验室主管做入职说明", lines:[
  "Welcome to the neuroscience lab.",
  "All visitors must wear a badge at all times.",
  "Samples stored in the freezer must be clearly labeled and dated.",
  "Before running an experiment, check the equipment calendar to avoid scheduling conflicts.",
  "Any spill involving chemicals should be reported to the lab manager immediately, regardless of its size.",
  "Research assistants who wish to access the imaging room after hours must first obtain written permission from their supervisor.",
  "Although the data server is backed up every night, you are still responsible for keeping a separate copy of any files you consider important."]},
 {pic:"📜", place:"特藏档案室", who:"档案管理员讲规定", lines:[
  "This is the university’s special collections room.",
  "Pens are not permitted near the documents.",
  "Please handle each manuscript with the cotton gloves provided.",
  "Most of the letters in this collection were written by early faculty members.",
  "Requests to photograph rare materials must be submitted at least two days in advance.",
  "Because some of these maps are more than three centuries old, they can only be viewed under supervision.",
  "Researchers who plan to cite unpublished materials in their work should consult the archivist about copyright restrictions before submission."]},
 {pic:"💼", place:"就业中心讲座", who:"职业顾问讲面试准备", lines:[
  "Thanks for joining today’s workshop.",
  "We’ll focus on preparing for interviews.",
  "Research the organization thoroughly before you apply.",
  "Employers often ask you to describe a time you solved a problem.",
  "Practicing your answers aloud will help you sound more natural and confident.",
  "If you are offered a position, it is perfectly acceptable to ask for a few days to consider it.",
  "Following up with a short thank-you message within a day of the interview can leave a lasting positive impression on the hiring team."]}
]};

/* ---------- Take an Interview: 4 questions, more abstract each time ---------- */
DATA.int = {
n:[
 {topic:"课余生活", qs:[
  "Thanks for joining us today. We’re interested in how students spend their free time. To start, what do you usually do on weekends?",
  "Do you prefer spending your free time alone or with other people? Why?",
  "Some universities organize lots of weekend events for students. Would you attend them? Why or why not?",
  "In your opinion, should universities require every student to join at least one club? Explain your view."]},
 {topic:"科技与学习", qs:[
  "We’re doing a survey about technology and studying. What device do you use most often for schoolwork, and why?",
  "Do you prefer reading on paper or on a screen? Explain.",
  "Some teachers don’t allow phones in class. What do you think of that rule?",
  "How do you think technology will change the way students learn in the next ten years?"]}
],
h:[
 {topic:"校园环保", qs:[
  "We’re researching student attitudes toward sustainability. What is one thing you do to reduce waste in your daily life?",
  "Our university is considering banning single-use plastic bottles on campus. How would that affect you?",
  "Some people say individual actions make little difference compared to government policy. Do you agree?",
  "If you could propose one environmental project for your university, what would it be, and how would you convince others to support it?"]},
 {topic:"边读书边工作", qs:[
  "We’re interested in students who work while studying. Have you ever had a part-time job? What did you learn from it?",
  "Do you think working during university helps or hurts academic performance? Why?",
  "Some employers value work experience more than grades. Is that fair?",
  "Imagine you had to choose between an unpaid internship in your field and a paid job unrelated to your studies. Which would you choose, and why?"]}
],
x:[
 {topic:"AI 与教育", qs:[
  "We’re studying how students use AI tools. How, if at all, have you used AI to help with your studies?",
  "Where would you draw the line between using AI as a tool and using it to avoid learning?",
  "Some argue that universities should redesign assessments rather than try to detect AI use. What is your position?",
  "In the long run, do you think widespread AI will make human expertise more or less valuable? Support your view with reasons."]},
 {topic:"城市宜居性", qs:[
  "We’re researching what makes cities livable. What is one feature of your hometown that you think works well?",
  "Should city governments prioritize public transportation over building new roads? Why?",
  "Rapid urban growth often raises housing costs. Who should be responsible for addressing this problem?",
  "Some experts predict that remote work will reduce the importance of big cities. Do you find this convincing? Explain your reasoning."]}
]};
