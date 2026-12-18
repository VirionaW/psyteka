"use strict";
// Keys belong to the editions linked below. Only response codes, no questionnaire texts.
// One-based item numbers. Negative numbers indicate reverse coding.
(() => {
 const series=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 const scale=(name,items,limits)=>({name,items,limits});
 const total=(name,limits)=>({name,total:true,limits});
 const schoolBands=["Ниже нормы","В пределах нормы"];
 const schoolPair=(name,a,b,bound)=>scale(name,[a,b],[[bound,8],schoolBands]);
 const levels=["Низкий","Средний","Высокий"];
 const group=(a,b)=>[[a,b,Infinity],levels];
 const forms=[
  {
   id:"sch-situation-12-2025",name:"Школьная ситуация (краткая версия)",theme:"Адаптация",
   author:"В. К. Зарецкий, А. Б. Холмогорова, А. С. Радчиков, Е. Н. Клименкова (2025)",
   source:"https://psyjournals.ru/journals/bppe/archive/2025_n2/bppe_2025_n2_Zaretsky_Kholmogorova_et_al.pdf#page=14",age:"7-18 лет",n:12,first:1,
   goal:"Выяснить, как ребенок относится к занятиям, где сталкивается с трудностями и какую поддержку получает в школе и дома.",
   instructions:"Запиши ответ на каждый вопрос в строке с тем же номером. Выбери один вариант от «Нет» до «Да».",
   procedure:"Используйте 12 вопросов из приложения. Уточните, как ребенок понял варианты с частичным согласием. При обсуждении разделяйте мнение ребенка о родителях и позицию самих родителей.",
   labels:["Нет","Скорее нет, чем да","Скорее да, чем нет","Да"],
   scales:[schoolPair("Отношение к учебе и предметам",1,2,5),schoolPair("Отсутствие хронических трудностей в учебе",-3,-4,2),
    schoolPair("Учителя",5,6,5),schoolPair("Отношение родителей к учебе и школе",-7,-8,4),
    schoolPair("Отсутствие прогулов",-9,-10,5),schoolPair("Досуг",11,12,4),total("Общий балл",group(31,43))],
   interpret:"Низкая сумма указывает на трудности в школьной жизни. Сначала обсудите шкалы ниже нормы. Высокая сумма не исключает отдельных проблем. Границы приведены по таблице норм краткой версии."
  },
  {
   id:"sch-shudji-30-2018",name:"Многомерная шкала удовлетворенности жизнью школьников (ШУДЖИ)",theme:"Адаптация",
   author:"О. А. Сычев, Т. О. Гордеева, М. В. Лункина, Е. Н. Осин, А. Н. Сиднева (2018)",
   origin:"Разработка на основе MSLSS Э. С. Хюбнера.",source:"https://psyjournals.ru/journals/pse/archive/2018_n6/pse_2018_n6_Sychev_Gordeeva_et_al.pdf#page=8",age:"8-12 лет",n:30,first:1,
   goal:"Сравнить, насколько ребенок доволен отношениями с семьей, друзьями и учителями, своей школьной жизнью и собой.",
   instructions:"Отметь, как часто каждое высказывание подходит тебе. Для каждого номера выбери один ответ.",
   procedure:"Возьмите форму ШУДЖИ из 30 утверждений. В исследовании младших школьников психолог зачитывал инструкцию и утверждения вслух. Большинство участников были в возрасте 9-11 лет.",
   labels:["Никогда","Иногда","Часто","Почти всегда","Всегда"],
   scales:[scale("Семья",[1,6,11,16,21,26]),scale("Школа",[2,7,12,-17,22,-27]),scale("Учителя",[3,8,13,18,23,28]),
    scale("Я сам",[4,9,14,19,24,29]),scale("Друзья",[5,10,15,20,25,30])],
   interpret:"Чем выше сумма, тем больше удовлетворенность этой стороной жизни. Если оценки школы и учителей расходятся, уточните, что нравится ребенку на уроках и что мешает ему в остальное время."
  },
  {
   id:"sch-climate-39-2024",name:"Климат в классе",theme:"Общение",
   author:"Н. Б. Шумакова, Ю. П. Кошелева, Н. В. Козырева (2024)",
   origin:"Русская версия Н. Б. Шумаковой, Е. И. Щеблановой и М. Г. Сороковой (2023). Здесь приведен ключ из публикации 2024 года по выборке Республики Беларусь.",
   source:"https://psyjournals.ru/journals/psyedu/archive/2024_n3/psyedu_2024_n3_Shumakova_et_al.pdf#page=19",age:"10-18 лет",n:39,first:0,
   goal:"Оценить, как ученики воспринимают поддержку учителя, сотрудничество, соперничество и организацию работы в классе.",
   instructions:"Подумай о том, что обычно происходит в твоем классе. Отметь один ответ в каждой строке.",
   procedure:"При групповом проведении дайте каждому возможность отвечать самостоятельно. Используйте порядок всех 39 пунктов приложения. Для разбора с классом обобщайте ответы без имен.",
   labels:["Совершенно неверно","Скорее неверно","Скорее верно","Совершенно верно"],
   scales:[scale("Поддерживающий учитель",[5,6,7,11,21,22,23,-34,35,36]),scale("Сотрудничество с одноклассниками",[-3,4,8,9,-19,-24,25,33,-37]),
    scale("Организация работы в классе",[13,14,15,18,-27,29,39]),scale("Соперничество с одноклассниками",[2,10,16,17,20,26]),
    scale("Давление школьной среды",[1,28,38]),scale("Вовлеченность одноклассников в учебу",[-12,-30,31,32])],
   interpret:"У шкал сотрудничества и организации обратное направление. Чем выше баллы, тем слабее сотрудничество и хуже организована работа. По другим шкалам рост балла означает усиление названного признака. Максимумы шкал различаются."
  },
  {
   id:"sch-oasd-15-2017",name:"Детский опросник оптимистического стиля объяснения успехов и неудач (ОАС-Д)",theme:"Мотивация",
   author:"Т. О. Гордеева, О. А. Сычев, Е. Н. Осин (2017)",
   source:"https://psyjournals.ru/journals/chp/archive/2017_n2/chp_2017_n2_Gordeeva_Sychev_Osin.pdf#page=9",age:"10-14 лет",n:15,first:0,pair:true,
   goal:"Сопоставить, как ребенок объясняет причины собственных успехов и неудач.",
   instructions:"Представь себя на месте героя каждой истории. Отметь букву того объяснения, которое тебе ближе.",
   procedure:"Предъявите 15 ситуаций с двумя вариантами из приложения. В листе фиксируйте буквы. При вводе с клавиатуры также принимаются 1 для А и 2 для Б.",
   labels:["А","Б"],
   scales:[scale("Оптимизм в ситуациях успеха",[-1,2,3,-4,5,14,-15]),scale("Оптимизм в ситуациях неудач",[6,7,8,-9,10,11,12,-13]),total("Общий показатель оптимизма")],
   interpret:"Рост балла отражает более частый выбор оптимистических объяснений. Отдельно разберите, связывает ли ребенок успех со своими действиями и как объясняет неудачу. У шкал разное число ситуаций."
  },
  {
   id:"sch-perseverance-12-2024",name:"Шкала настойчивости для подростков",theme:"Мотивация",
   author:"М. А. Одинцова, Н. П. Радчикова (2024)",
   source:"https://psyjournals.ru/journals/pse/archive/2024_n6/pse_2024_n6_Odintsova_Radchikova.pdf#page=11",age:"12-18 лет",n:12,first:1,
   goal:"Различить настойчивость в достижении цели, готовность преодолевать трудности и склонность продолжать бесполезные действия.",
   instructions:"Оцени, насколько ты согласен с каждым утверждением, исходя из того, как обычно поступаешь. В каждой строке выбери одну цифру.",
   procedure:"Откройте приложение 1. Предъявите подростку все 12 утверждений и семибалльную шкалу. Обратите внимание на среднюю позицию «Когда как».",
   labels:["Совершенно не согласен","Не согласен","Скорее не согласен, чем согласен","Когда как","Скорее согласен, чем не согласен","Согласен","Совершенно согласен"],
   scales:[scale("Достижение целей",[1,4,7,10]),scale("Преодоление трудностей",[2,5,8,11]),scale("Неуместная настойчивость",[3,6,9,12])],
   interpret:"Рассмотрите три суммы по отдельности. Высокий балл по третьей шкале может отражать трудность смены неэффективной стратегии. Обсудите, по каким признакам подросток решает изменить способ действия."
  },
  {
   id:"sch-activation-9-2026",name:"Самоактивация подростков (краткая версия)",theme:"Мотивация",
   author:"М. А. Одинцова, Н. П. Радчикова, Е. М. Семенова, Л. А. Комин (2026)",
   source:"https://psyjournals.ru/journals/bppe/archive/2026_n2/bppe_2026_n2_Odintsova_Radchikova_et_al.pdf#page=16",age:"13-18 лет",n:9,first:0,
   goal:"Оценить, насколько подросток готов действовать самостоятельно и мобилизовать силы для повседневных дел.",
   instructions:"Для каждого утверждения отметь, насколько оно описывает твое поведение. Выбери одну цифру от 0 до 4.",
   procedure:"Используйте краткую подростковую форму из девяти пунктов. При переносе сохраняйте ноль как отдельный ответ. Программа сама изменит направление обратных пунктов.",
   labels:["Совершенно не согласен","Скорее не согласен","Нечто среднее","Скорее согласен","Совершенно согласен"],
   scales:[scale("Самостоятельность",[-1,-6,-7]),scale("Физическая активация",[-3,4,-8]),scale("Психологическая активация",[2,5,9]),total("Самоактивация")],
   interpret:"Чем выше сумма, тем выраженнее самоактивация. Если подросток отмечает интерес к делам, но низкую физическую активность, уточните, как на него влияют нагрузка и самочувствие."
  },
  {
   id:"sch-stressors-65-2024",name:"Опросник повседневных стрессоров для подростков",theme:"Адаптация",
   author:"Л. А. Головей, О. С. Галашева (2024)",
   source:"https://psyjournals.ru/journals/psyedu/archive/2024_n2/psyedu_2024_n2_Golovey_Galasheva.pdf#page=17",age:"13-17 лет",n:65,first:0,events:true,
   goal:"Определить, в каких сферах за последние две недели чаще возникали трудности и насколько сильно подросток их переживал.",
   instructions:"Отметь события последних двух недель. Возле каждого выбранного номера укажи силу переживания от 1 до 10. Если события не было, оставь строку пустой.",
   procedure:"Дайте подростку перечень из приложения. При вводе психолог отмечает 0 только при подтвержденном отсутствии события. Неясный или пропущенный ответ оставьте пустым.",
   labels:["Не было",...series(1,10).map(String)],
   scales:[scale("Одиночество, самочувствие",series(1,9)),scale("Дела, планирование",series(10,16)),scale("Страхи, беспокойство",series(17,25)),
    scale("Мистические страхи",series(26,28)),scale("Самоотношение",series(29,35)),scale("Финансы",series(36,40)),
    scale("Отвержение",series(41,48)),scale("Школа, учеба",series(49,57)),scale("Общение со старшими",series(58,65))],
   interpret:"В каждой сфере смотрите число событий вместе с суммой переживаний. Одна сильная реакция и несколько слабых могут дать одинаковую сумму. Уточните, какие именно события подросток считает самыми трудными."
  },
  {
   id:"sch-cyrm28-2026",name:"Жизнеспособность детей и молодежи (CYRM-28)",theme:"Адаптация",
   author:"М. Унгар и соавт. / А. В. Махнач, А. И. Лактионова (2026)",
   origin:"Child and Youth Resilience Measure. Российская адаптация А. В. Махнача и А. И. Лактионовой.",
   source:"https://psyjournals.ru/journals/pse/archive/2026_n2/pse_2026_n2_Makhnach_Laktionova.pdf#page=14",age:"13-21 год",n:28,first:1,
   goal:"Определить, какие личные навыки, семейная поддержка и возможности окружения помогают справляться с трудностями.",
   instructions:"Оцени каждый пункт о себе, своей семье и окружении. Выбери для него одну цифру от 1 до 5.",
   procedure:"Для этой версии используйте 28 вопросов приложения. Уточните, кого участник имеет в виду, говоря о людях, которые о нем заботятся. Выборка включает подростков и молодых взрослых.",
   labels:["Совсем нет","Немного","В некоторой степени","В значительной степени","В очень большой степени"],
   scales:[scale("Индивидуальные характеристики",[2,8,11,13,21,14,18,4,15,20,25]),scale("Семейная поддержка",[5,7,6,12,17,24,26]),
    scale("Контекст",[9,22,23,3,16,1,10,19,27,28]),total("Общая жизнеспособность")],
   interpret:"Высокий балл означает большую доступность ресурсов. Приведены сырые суммы по трем основным шкалам и общая сумма. При сравнении сфер учитывайте разное число пунктов в них."
  },
  {
   id:"sch-uvps-15-5-2026",name:"Уровень выраженности потребности в самопознании (УВПС)",theme:"Самооценка",
   author:"А. В. Калашник / Н. П. Радчикова и соавт. (2026)",
   origin:"Краткая версия Н. П. Радчиковой, М. А. Одинцовой, М. Г. Сороковой и А. В. Гонты по методике А. В. Калашник.",
   source:"https://psyjournals.ru/journals/ssc/archive/2026_n3/ssc_2026_n3_Radchikova_Odintsova_et_al.pdf#page=16",age:"10-18 лет",n:20,first:1,control:15,
   goal:"Определить, как подросток стремится понять себя через общение, работу над собой и размышления о своем опыте.",
   instructions:"Оцени каждое утверждение. Закончив первый список, перейди ко второму. Нумерация во втором списке снова начинается с 1.",
   procedure:"Используйте приложение А. После 15 основных пунктов идут пять контрольных с собственной нумерацией. Сохраните порядок и введите обе части.",
   labels:["Неверно","Скорее неверно, чем верно","Скорее верно, чем неверно","Верно"],
   scales:[scale("Познание себя через других",[1,4,7,10,13],group(14,18)),scale("Самоизменение",[2,5,8,11,14],group(14,18)),
    scale("Саморефлексия",[3,6,9,12,15],group(13,17)),total("Потребность в самопознании",group(43,53)),scale("Социальная желательность",[-16,-17,-18,-19,-20])],
   interpret:"При социальной желательности выше 14 баллов ответы могут отражать стремление выглядеть лучше. Этот показатель не входит в общую сумму. Границы уровней взяты из приложения А."
  },
  {
   id:"sch-responsibility-27-2024",name:"Ответственность у подростков",theme:"Самооценка",
   author:"Е. Е. Данилова, Л. А. Бегунова, А. Г. Лисичкина, Д. А. Андреева (2024)",
   source:"https://psyjournals.ru/journals/psyedu/archive/2024_n3/psyedu_2024_n3_Danilova_Begunova_et_al.pdf#page=8",age:"16-19 лет",n:27,first:1,rejectControl:15,
   goal:"Узнать, в каких ситуациях подросток берет ответственность на себя и в каких склонен ее избегать.",
   instructions:"Отметь степень согласия с каждым утверждением. Для одного номера выбери только один ответ.",
   procedure:"Используйте все 27 утверждений. Сначала проверьте контрольные ответы. При максимуме по шкале лжи содержательные результаты не выводятся.",
   labels:["Совершенно не согласен","Не согласен","Отчасти согласен","Скорее согласен","Совершенно согласен"],
   scales:[scale("Поддержка",[8,9,13,18,21,27]),scale("Самоконтроль",[1,3,12,15]),scale("Совесть",[17,20,24]),
    scale("Социальная ответственность",[6,19,26]),scale("Забота об окружающей среде",[5,11,14,16]),total("Общий показатель"),
    scale("Избегание ответственности",[4,7,23,25]),scale("Шкала лжи",[2,10,22])],
   interpret:"В общую сумму входят первые пять шкал. Рост отдельного показателя избегания отражает склонность уходить от ответственности. При 15 баллах по шкале лжи авторы признают результат недостоверным."
  },
  {
   id:"sch-bsmas-6-2023",name:"Бергенская шкала зависимости от социальных сетей (BSMAS)",theme:"Мониторинг риска",
   author:"С. Андреассен и соавт. / Д. С. Корниенко и соавт. (2023)",
   origin:"Bergen Social Media Addiction Scale. Русскоязычная форма из приложения к статье Д. С. Корниенко и соавторов.",
   source:"https://psyjournals.ru/journals/sps/archive/2023_n2/sps_2023_n2_Kornienko_et_al.pdf#page=14",age:"13-18 лет",n:6,first:1,
   goal:"Оценить, как часто за последний год подростку было трудно контролировать пользование социальными сетями.",
   instructions:"Для каждого номера укажи, как часто такая ситуация возникала за последний год. Выбери один ответ.",
   procedure:"Сверьте форму из шести утверждений. При обсуждении уточните, когда использование социальных сетей мешало учебе, отношениям или другим делам.",
   labels:["Очень редко","Редко","Иногда","Часто","Очень часто"],
   scales:[scale("Выраженность признаков проблемного использования",series(1,6))],
   interpret:"Чем выше сумма, тем чаще подросток отмечал описанные проявления. Обратите внимание на потерю контроля и помехи повседневным делам. Порог для индивидуального заключения по этой сумме не задан."
  },
  {
   id:"sch-cope-30a-2024",name:"Копинг-стратегии подростков (COPE-30A)",theme:"Адаптация",
   author:"М. А. Одинцова, Н. П. Радчикова (2024)",
   origin:"Подростковая форма COPE-30A на основе опросника Ч. Карвера, М. Шейера и Дж. Вайнтрауба.",
   source:"https://psyjournals.ru/journals/psyedu/archive/2024_n3/psyedu_2024_n3_Odintsova_Radchikova.pdf#page=13",age:"12-18 лет",n:30,first:1,
   goal:"Выяснить, как подросток обычно справляется с трудностями.",
   instructions:"Вспомни, как ты обычно поступаешь, когда возникают трудности. Для каждого пункта отметь один ответ.",
   procedure:"Используйте внеситуативную форму.",
   labels:["Нет","Изредка","Иногда","Часто"],
   scales:[scale("Позитивное переформулирование и личностный рост",[11,17]),scale("Мысленный уход от проблемы",[4,20]),
    scale("Концентрация на эмоциях и их выражение",[10,22]),scale("Инструментальная поддержка",[3,12]),
    scale("Активное совладание",[9,23]),scale("Отрицание",[18,30]),scale("Обращение к религии",[1,5]),scale("Юмор",[7,15]),
    scale("Поведенческий уход от проблемы",[16,24]),scale("Сдерживание",[2,19]),scale("Эмоциональная поддержка",[8,25]),
    scale("Использование «успокоительных»",[14,26]),scale("Принятие",[21,27]),
    scale("Подавление конкурирующей деятельности",[13,28]),scale("Планирование",[6,29])],
   interpret:"Чем выше балл, тем чаще используется стратегия. Обсудите, в каких ситуациях она помогала. Общей суммы нет."
  },
  {
   id:"sch-regush-60-2023",name:"Психологические проблемы подростков в реальной и виртуальной среде",theme:"Адаптация",
   author:"Л. А. Регуш, Е. В. Алексеева, О. Р. Веретина, А. В. Орлова, Ю. С. Пежемская (2023)",
   origin:"Форма из 60 утверждений о повседневных переживаниях подростка.",
   source:"https://psyjournals.ru/journals/chp/archive/2023_n1/chp_2023_n1_Regush_et_al.pdf#page=7",age:"13-17 лет",n:60,first:1,average:true,
   goal:"Определить, какие стороны жизни вызывают у подростка наибольшее беспокойство в школе, дома, в общении и в интернете.",
   instructions:"Для каждого утверждения отметь, насколько ты с ним согласен. Выбери один ответ в каждой строке.",
   procedure:"Предложите подростку оценить собственные переживания. Для обсуждения выберите сферы с наиболее высокими средними оценками.",
   labels:["Абсолютно не согласен","Скорее нет","Трудно сказать","Скорее согласен","Совершенно согласен"],
   scales:[scale("Общественная и личная безопасность",series(1,10)),scale("Становление идентичности",series(11,20)),
    scale("Общение",series(21,30)),scale("Взаимоотношения с родителями",series(31,40)),
    scale("Погруженность в интернет",series(41,50)),scale("Школа",series(51,60)),total("Общая проблемная озабоченность")],
   interpret:"Чем выше средний балл, тем сильнее подростка волнует эта сфера. Даже при невысоком общем результате отдельная проблема может быть значимой. Уточните, с какой ситуации подросток хотел бы начать разговор."
  }
 ];
 function label(d,i){
  return d.control&&i>=d.control?"II · "+(i-d.control+1):String(i+1);
 }
 function legend(d){
  if(d.pair)return "А или Б. Сохраните порядок вариантов из каждой истории.";
  if(d.events)return "0 – события не было. 1-10 – сила переживания. Пустая ячейка – нет ответа.";
  return d.labels.map((v,i)=>(d.first+i)+" – "+v.toLowerCase()).join("  ·  ");
 }
 function key(d,s){
  if(d.average&&s.total)return "Среднее всех "+s.items.length+" ответов";
  if(s.total)return "Сумма первых "+s.components+" шкал";
  if(d.pair)return s.items.map(i=>Math.abs(i)+(i<0?"а":"б")).join(", ");
  if(d.control&&Math.abs(s.items[0])>d.control)return "II, 1-5 (все обратные)";
  return s.items.map(i=>Math.abs(i)+(i<0?"*":"")).join(", ");
 }
 function bands(s){
  if(!s.limits)return "";
  let start=s.min;
  return s.limits[0].map((n,i)=>{
   const end=Math.min(n,s.max),v=(start===end?end:start+"-"+end)+" – "+s.limits[1][i].toLowerCase();
   start=end+1;return v;
  }).join(", ");
 }
 function prepare(d){
  d.last=d.first+d.labels.length-1;
  d.workflow="schoolScales";
  d.kind=d.format="Опросник";
  d.calculator=true;
  d.count=d.pair?"15 ситуаций":d.events?"65 событий":d.control?"15 + 5 пунктов":d.n+" "+(d.id.includes("situation")||d.n===28?"вопросов":"утверждений");
  d.questions=Array.from({length:d.n},(_,i)=>"№ "+label(d,i));
  d.options=d.labels.slice();
  d.forms=[{label:"Авторский опросник и ключ",url:d.source}];
  const parts=[];
  for(const s of d.scales){
   if(s.total){s.items=parts.flat();s.components=parts.length}
   else parts.push(s.items);
   const factor=d.average?1:s.items.length;
   s.min=d.first*factor;s.max=d.last*factor;
  }
  d.rule=d.pair?"За совпадение с ключом начисляется 1 балл, за другой ответ – 0.":
    d.events?"По каждой строке ключа подсчитайте число отмеченных событий и отдельно сумму оценок их силы.":
    d.average?"По каждой шкале разделите сумму баллов на число пунктов шкалы. Общий показатель вычисляйте по всем ответам до округления.":
    "Сложите баллы по каждому набору пунктов."+(d.scales.some(s=>s.items.some(i=>i<0))?" Пункты со звездочкой учитываются в обратном порядке. Вычтите ответ из "+(d.first+d.last)+".":"");
  d.scoring=d.rule+" "+d.scales.map(s=>s.name+" ("+key(d,s)+")"+(s.limits?" – "+bands(s):"")).join(". ")+".";
  d.legend=legend(d);
  return d;
 }
 function parse(d,value){
  if(typeof value!=="string"&&typeof value!=="number")return null;
  const v=String(value).trim();
  if(d.pair)return /^[аАaA1]$/.test(v)?0:/^[бБbB2]$/.test(v)?1:null;
  return /^(\d|10)$/.test(v)&&Number(v)>=d.first&&Number(v)<=d.last?Number(v):null;
 }
 function score(d,answers){
  if(!Array.isArray(answers)||answers.length!==d.n)return null;
  const a=Array.from(answers,v=>parse(d,v));
  if(a.includes(null))return null;
  const scales=[];
  for(const s of d.scales){
   const sum=s.items.reduce((sum,k)=>{
    const v=a[Math.abs(k)-1];
    return sum+(k<0?d.first+d.last-v:v);
   },0);
   const raw=d.average?Math.round(100*sum/s.items.length)/100:sum;
   if(d.events)scales.push({name:s.name+" · события",raw:s.items.filter(k=>a[k-1]>0).length,min:0,max:s.items.length});
   const band=s.limits?s.limits[1][s.limits[0].findIndex(x=>raw<=x)]:"";
   scales.push({name:s.name+(d.events?" · сила":""),raw,min:s.min,max:s.max,band});
  }
  const last=scales[scales.length-1];
  if(d.rejectControl&&last.raw===d.rejectControl)return {complete:false,invalid:true,caption:"Шкала лжи достигла 15 баллов. По авторскому ключу результат недостоверен.",scales:[last]};
  const caption=d.control&&last.raw>14?"Социальная желательность выше 14 баллов. Учитывайте возможность смещения ответов.":"";
  return {complete:true,caption,scales};
 }
 const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const link=d=>'<a href="'+esc(d.source)+'" target="_blank" rel="noopener noreferrer">Открыть авторский опросник ↗</a>';
 function instruction(d){
  return '<h3>Цель</h3><p>'+esc(d.goal)+'</p><h3>Проведение</h3><p>'+esc(d.origin)+' '+esc(d.procedure)+'</p><h3>Инструкция к листу ответов</h3><blockquote class="kid-instruction">'+esc(d.instructions)+'</blockquote><h3>Ключ</h3><p>'+esc(d.legend+" "+d.scoring)+'</p><h3>Интерпретация</h3><p>'+esc(d.interpret)+'</p>'+link(d);
 }
 function materials(d){
  return '<p>'+link(d)+'</p><blockquote class="kid-instruction">'+esc(d.instructions)+'</blockquote>';
 }
 function guide(p,d,card,goal){
  p.heading();p.para(card.author,12,true,4);p.para(card.age+"   ·   "+d.count,12);
  if(d.origin)p.para(d.origin,11.5);
  p.section("Цель",goal||d.goal);
  p.section("Проведение",d.procedure+" Прочитайте инструкцию из приложения к публикации. Ниже дано пояснение к листу ответов.");
  p.section("Инструкция к листу ответов",d.instructions);
  p.para(d.legend,11.5);
  p.section("Ключ",d.rule);
  const extended=d.scales.some(s=>s.limits);
  const heading=["Шкала",d.pair?"Совпадения":"Пункты",extended?"Границы в баллах":d.events?"Число / сила":"Баллы"];
  p.table(heading,d.scales.map(s=>[s.name,key(d,s),bands(s)||(d.events?"0-"+s.items.length+" / ":"")+s.min+"-"+s.max]),
   extended?[154,96,274]:d.scales.length>12?[320,102,102]:[195,227,102],{size:11.5,align:0,min:20,pad:d.scales.length>12?3:4});
  p.section("Интерпретация",d.interpret);
  p.para("Источник · "+d.source,10.5);
 }
 function blank(p,d,register){
  p.title="Лист ответов";p.intro(d.instructions,"");
  if(!d.events&&!d.pair)p.para(d.legend,11.5);
  if(d.events){
   const rows=Array.from({length:22},(_,i)=>[0,22,44].flatMap(j=>[i+j<65?i+j+1:"",""]));
   p.table(["№","Сила, 1-10","№","Сила, 1-10","№","Сила, 1-10"],rows,[35,135,35,135,35,135],{align:-1,min:25});return;
  }
  const headings=d.pair?d.labels:series(d.first,d.last);
  if(d.control){
   p.para("I",12,true,3);register(p,d.control,headings,1,1,215);
   p.para("II",12,true,3);register(p,d.n-d.control,headings,1);
  }else register(p,d.n,headings,d.n>50?3:d.n>16?2:1);
 }
 function calculator(d,{rows,rowIndex,calcMode}){
  const row=rows[rowIndex],many=calcMode==="class";
  let html='<section class="sch-scale-entry"><div class="calc-mode"><button type="button" class="btn '+(!many?'primary':'')+'" data-cmode="one">Один участник</button><button type="button" class="btn '+(many?'primary':'')+'" data-cmode="class">Группа / класс</button></div>';
  if(many)html+='<div class="group-tools"><label>Участник <select id="participantSelect">'+rows.map((r,i)=>'<option value="'+i+'" '+(i===rowIndex?'selected':'')+'>'+(i+1)+'. '+esc(r.name||"Участник")+'</option>').join("")+'</select></label><button type="button" class="btn" id="addParticipant">Добавить участника</button></div><details><summary>Вставить список класса</summary><label class="psy-six-label">По одному имени или коду в строке<textarea id="psyRosterCodes" rows="4"></textarea></label><button class="btn" data-sch-bulk>Добавить список</button></details>';
  html+='<label class="psy-six-label">Имя или код участника<input maxlength="120" id="'+(many?"participantName":"schRespondent")+'" value="'+esc(row.name)+'"></label><p>'+link(d)+'</p><p>'+esc(d.legend)+'</p>';
  if(d.events)html+='<p>Для ввода 1 нажмите 1 и Enter. Для 10 нажмите 1, затем 0.</p>';
  if(d.pair)html+='<p>На клавиатуре 1 соответствует А, 2 соответствует Б.</p>';
  if(d.control)html+='<h3>Часть I</h3>';
  html+='<div class="psy-six-state pending" role="status"></div><div class="psy-six-answer-grid">';
  d.questions.forEach((q,i)=>{
   const val=row.answers?.[i]??"";
   if(d.control&&i===d.control)html+='</div><h3>Часть II</h3><div class="psy-six-answer-grid">';
   html+='<label><span>'+esc(q)+'</span><select data-sch-item="'+i+'" aria-label="Ответ '+esc(q)+'"><option value="">–</option>'+
    d.labels.map((v,k)=>{
     const code=d.pair?v:k+d.first;
     return '<option value="'+code+'" title="'+esc(v)+'" '+(parse(d,val)===k+d.first?'selected':'')+'>'+code+'</option>';
    }).join("")+'</select></label>';
  });
  return html+'</div><div class="class-actions"><button class="btn" data-sch-skip>К пропуску</button>'+
   (many?'<button class="btn primary" id="nextParticipant">Следующий участник</button>':'')+
   '<button class="btn" id="resetParticipant">Очистить ответы</button></div>'+
   '<div data-sch-out></div><div data-sch-class></div><button class="btn" data-sch-file disabled>Скачать результаты CSV</button></section>';
 }
 const decimal=v=>String(v).replace(".",",");
 function matrix(d,rows){
  const results=rows.map(r=>score(d,r.answers));
  const cols=results.find(z=>z?.complete)?.scales.map(s=>s.name)||[];
  return [["Участник","Статус",...cols],...results.map((z,i)=>[
   rows[i].name||"Участник "+(i+1),z?.caption||(z?.complete?"Заполнено":"Не все ответы"),
   ...cols.map((_,j)=>z?.complete?decimal(z.scales[j].raw):"")
  ])];
 }
 function exportFile(d,rows){
  const table=matrix(d,rows);
  const quote=x=>'"'+String(x).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
  const content="\uFEFF"+table.map(r=>r.map(quote).join(";")).join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));
  a.download=d.name+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 function bind(d,ctx){
  const root=document.querySelector(".sch-scale-entry");
  if(!root)return;
  const row=ctx.rows[ctx.rowIndex],one=s=>root.querySelector(s),inputs=Array.from(root.querySelectorAll("[data-sch-item]"));
  const file=one("[data-sch-file]");
  const mark=()=>window.dispatchEvent(new Event("psy-assessment-dirty"));
  function update(){
   const z=score(d,row.answers),done=inputs.filter(n=>n.value!=="").length;
   const state=one(".psy-six-state");
   state.className="psy-six-state "+(z?.complete?"ready":"pending");
   state.textContent=z?.invalid?z.caption:"Заполнено "+done+" из "+d.n+(z?.complete?" · Расчет выполнен":"");
   const out=one("[data-sch-out]");
   out.innerHTML=z?.complete?'<h3>Результаты</h3>'+(z.caption?'<p>'+esc(z.caption)+'</p>':'')+
    '<div class="psy-six-results">'+z.scales.map(s=>'<div><strong>'+esc(s.name)+'</strong><span>'+decimal(s.raw)+' ('+s.min+'-'+s.max+')'+(s.band?' · '+esc(s.band):'')+'</span></div>').join("")+'</div><p>'+esc(d.interpret)+'</p>':"";
   file.disabled=!ctx.rows.some(r=>score(d,r.answers)?.complete);
   if(ctx.calcMode==="class")one("[data-sch-class]").innerHTML='<h3>Результаты класса</h3><div class="results-table"><table>'+matrix(d,ctx.rows).map((cells,i)=>{
    const t=i?"td":"th";
    return "<tr>"+cells.map(c=>"<"+t+">"+esc(c)+"</"+t+">").join("")+"</tr>";
   }).join("")+"</table></div>";
  }
  one("#schRespondent,#participantName").oninput=e=>{
   row.name=e.target.value;
   const select=one("#participantSelect");
   if(select)select.options[ctx.rowIndex].text=(ctx.rowIndex+1)+". "+(row.name||"Участник");
   mark();update();
  };
  one("[data-sch-skip]").onclick=()=>inputs.find(n=>!n.value)?.focus();
  if(one("[data-sch-bulk]"))one("[data-sch-bulk]").onclick=()=>ctx.onBulkAdd(one("#psyRosterCodes").value.split(/[\n;,]+/));
  file.onclick=()=>exportFile(d,ctx.rows);
  const next=i=>inputs[i+1]?.focus();
  inputs.forEach((input,i)=>{
   const change=()=>{row.answers[i]=input.value;mark();update()};
   input.onchange=change;
   input.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==="Enter"){e.preventDefault();next(i);return}
    if(e.key==="Backspace"||e.key==="Delete"){e.preventDefault();input.value="";change();return}
    if(e.key.length!==1)return;
    if(d.events&&e.key==="0"&&input.value==="1"){
     e.preventDefault();input.value="10";change();next(i);return;
    }
    const value=parse(d,e.key);
    if(value===null)return;
    e.preventDefault();input.value=d.pair?d.labels[value]:String(value);change();if(!d.events||value!==1)next(i);
   };
   input.onpaste=e=>{
    const raw=e.clipboardData?.getData("text")||"";
    const codes=raw.replace(/\r/g,"").replace(/\n$/,"").split(/[\t\n,;]/).flatMap(x=>x.trim().split(/ +/));
    if(!codes.length)return;
    e.preventDefault();
    if(codes.length+i>d.n||codes.some(v=>parse(d,v)===null))return alert("Проверьте число ответов и допустимые значения.");
    if(codes.some((_,j)=>inputs[i+j].value!=="")&&!confirm("Заменить заполненные ответы?"))return;
    codes.forEach((v,j)=>{const a=parse(d,v);inputs[i+j].value=d.pair?d.labels[a]:String(a);row.answers[i+j]=inputs[i+j].value});
    mark();update();next(i+codes.length-1);
   };
  });
  update();
 }
 // Catalog icons use the existing illustration frame. No test stimuli are shown.
 const shapes=[
  '<path fill="#9dc6b4" d="M17 42h66v40H17z"/><path fill="#eaa975" d="M8 42L50 12l42 30z"/><path fill="#fff" d="M25 51h10v13H25zm40 0h10v13H65zM43 58h14v24H43z"/><circle cx="50" cy="31" r="6" fill="white"/>',
  '<circle cx="50" cy="50" r="31" fill="#f3cf86"/><path d="M35 55q15 24 30 0M36 40v3m28-3v3"/>',
  '<path fill="#aad4bf" d="M14 15h58v42H41L23 69V57h-9z"/><path fill="#efc68e" d="M47 48h39v25h-7v9L66 73H47z"/><path d="M26 30h32M26 40h16"/>',
  '<circle cx="61" cy="35" r="17" fill="#f3cf86"/><path d="M61 9v4m26 22h-4M42 16l3 3m35-3-3 3"/><path fill="#aed4ce" d="M13 78Q4 58 22 51Q24 29 47 43Q63 43 67 59Q89 61 80 78Z"/>',
  '<path fill="#8fc2ad" d="M9 81l25-42 12 16 15-24 30 50Z"/><path d="M61 33V10l19 8-19 6" fill="#edaf86"/><path d="M53 45l8 7 8-7" stroke="white"/>',
  '<path fill="#ebbd77" d="M57 9L22 57h22l-5 34 39-50H53Z"/><path d="M24 24l7 7m46 38 6 6M11 43h8m56 13h11"/>',
  '<path fill="#b9d9d3" d="M15 22h70v60H15z"/><path d="M15 36h70M31 14v14m38-14v14M28 52h5m14 0h5m14 0h5M28 67h5m14 0h5"/><circle cx="69" cy="67" r="7" fill="#f3bc8c"/>',
  '<path fill="#98cbb1" d="M50 72C20 69 14 43 15 27Q52 32 50 72Zm0-17Q42 22 81 15Q84 50 50 55Z"/><path d="M50 82V50m0 22L30 45m20 10 18-24M25 83h50"/>',
  '<ellipse cx="43" cy="40" rx="26" ry="29" fill="#b4d7e5"/><path d="M32 43l18-18m-9 24 14-14" stroke="white"/><path d="M57 66l15 19q8 6 10-5L65 58" fill="#eeb27d"/>',
  '<path d="M23 17h54v68H23z" fill="#cedfd4"/><path d="M37 13h26v12H37z" fill="#ecbb84"/><path d="M32 40l5 5 8-10m-13 24 5 5 8-10m8-13h14M53 60h14"/>',
  '<rect x="28" y="12" width="44" height="76" rx="7" fill="#adcec9"/><path d="M44 78h12M43 20h14"/><path fill="#f4cb89" d="M46 30h39v26H65L53 64v-8h-7z"/><path d="M56 43h1m8 0h1m8 0h1"/>',
  '<circle cx="50" cy="50" r="34" fill="#c6dfe8"/><path d="M63 27L57 57 37 73 43 43z" fill="#f9c381"/><path d="M43 43L57 57M50 16v6m0 56v6m-34-34h6m56 0h6"/>',
  '<rect x="13" y="18" width="74" height="50" rx="6" fill="#aed6cb"/><path d="M50 68v12M32 81h36"/><circle cx="50" cy="43" r="18" fill="#ffefc5"/><path d="M32 43h36m-18-18q-16 18 0 36 16-18 0-36"/>'
 ];
 forms.forEach((d,i)=>{
  if(window.PSY_CATALOG.some(m=>m.id===d.id||m.name===d.name))return;
  prepare(d);
  const {id,name,theme,author,age,count,format,goal,source}=d;
  window.PSY_CATALOG.push({id,name,theme,author,age,count,format,goal,source});
  window.PSY_FULL_METHODS[name]=d;
  window.PSY_SIX_ART[name]='<svg xmlns="http://www.w3.org/2000/svg" class="method-art-personal psy-six-art" viewBox="0 0 100 100" aria-hidden="true"><rect x="1" y="1" width="98" height="98" rx="20" fill="#f5faf7" stroke="#c6dbd0" stroke-width="2"/><g stroke="#435b58" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+shapes[i]+'</g></svg>';
 });
 window.PSY_SCHOOL_SCALES={score,instruction,materials,guide,blank,calculator,bind};
})();
