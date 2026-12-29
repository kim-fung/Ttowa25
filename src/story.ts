import { CUSTOMERS, GRANNY, TAXI, tx, type CustomerType, type Model, type ProductId, type Text } from './data'

export type RegularId = 'minjae' | 'park' | 'sora' | 'okja'
export const perRegular = <T>(value: (id: RegularId) => T): Record<RegularId, T> => ({ minjae: value('minjae'), park: value('park'), sora: value('sora'), okja: value('okja') })

export interface Reply { text: Text; warmth: number; answer: Text }
export interface Scene { lines: Text[]; replies: [Reply, Reply] }

export interface Regular {
  id: RegularId
  name: Text
  about: Text
  model: Model
  type: CustomerType
  order: ProductId[]
  greetings: Text[]
  scenes: Scene[]
  /** How many scenes belong to the first five nights. The rest are set over the following year. */
  first: number
  /** Shown after the fifth night, warm or distant depending on the replies chosen. */
  ending: { warm: Text; cool: Text } | null
  /** Shown after the tenth night. */
  later: { warm: Text; cool: Text }
}

const reply = (en: string, ko: string, warmth: number, aEn: string, aKo: string): Reply => ({ text: tx(en, ko), warmth, answer: tx(aEn, aKo) })

export const REGULARS: Record<RegularId, Regular> = {
  minjae: {
    id: 'minjae', name: tx('Minjae', '민재'), about: tx('Civil service exam student', '공무원 시험 준비생'), model: 'minjae', type: CUSTOMERS[2], order: ['ramyeon', 'milk'],
    greetings: [
      tx('Hi. Can I sit for a bit if I buy something?', '안녕하세요. 뭐 사면 좀 앉아 있어도 돼요?'),
      tx('Me again. Same as last time.', '또 저예요. 지난번이랑 같은 걸로요.'),
      tx('You remembered the banana milk, right?', '바나나우유 기억하시죠?'),
      tx('Results come out at nine. I came here instead of sleeping.', '아홉 시에 결과가 나와요. 잠 대신 여기로 왔어요.'),
      tx('Hello. I have a lanyard now. Look.', '안녕하세요. 저 이제 사원증 있어요. 보세요.'),
      tx('It snowed on my badge.', '사원증에 눈이 쌓였어요.'),
    ],
    scenes: [
      {
        lines: [tx("It's my third try at the civil service exam.", '공무원 시험, 이번이 세 번째예요.'), tx('My mum thinks it is my second.', '엄마는 두 번째인 줄 아세요.')],
        replies: [
          reply('Eat first. Worry after.', '일단 먹고, 걱정은 나중에요.', 2, "…That's the best advice I've had all month.", '…이번 달에 들은 말 중에 제일 좋네요.'),
          reply('Maybe you should tell her.', '어머니께 말씀드리는 게 어때요?', 1, 'Yeah. Maybe. After this bowl.', '네. 아마도요. 이것만 먹고요.'),
        ],
      },
      {
        lines: [tx('The exam is this weekend.', '시험이 이번 주말이에요.'), tx('I walked past the study room and my feet came here.', '독서실로 가려고 했는데 발이 이쪽으로 왔어요.')],
        replies: [
          reply('This seat is yours until six.', '여섯 시까지 이 자리는 민재 씨 거예요.', 2, 'Then I will read one more chapter. Here.', '그럼 여기서 한 단원만 더 볼게요.'),
          reply('Your feet are not taking the exam.', '시험은 발이 보는 게 아니잖아요.', 1, 'Ha. My feet might do better.', '하하. 발이 더 잘 볼지도 몰라요.'),
        ],
      },
      {
        lines: [tx('It is over. I left two questions blank.', '끝났어요. 두 문제는 못 풀었어요.'), tx('I told my mum everything. She just asked if I had eaten.', '엄마한테 다 말했어요. 밥은 먹었냐고만 하시더라고요.')],
        replies: [
          reply('She sounds like she knew.', '어머니는 이미 알고 계셨나 봐요.', 2, 'I think she did. The whole time.', '그런 것 같아요. 처음부터요.'),
          reply('Two questions is not many.', '두 문제면 별로 안 많네요.', 1, 'You say that like you are grading it.', '채점하시는 분처럼 말씀하시네요.'),
        ],
      },
      {
        lines: [tx('Whatever the list says at nine, I wanted to say this first.', '아홉 시에 결과가 어떻든, 이 말부터 하고 싶었어요.'), tx('I studied better in here than anywhere else.', '여기서 공부가 제일 잘됐어요.')],
        replies: [
          reply('Come back and tell me. Either way.', '어떻게 되든 와서 알려 줘요.', 2, 'Either way. I promise.', '어떻게 되든요. 약속해요.'),
          reply('Go home and sleep a little.', '집에 가서 눈 좀 붙여요.', 1, 'Okay. Just a little.', '네. 조금만요.'),
        ],
      },
      {
        lines: [tx('First payday. I bought my mum a gift set. The big one.', '첫 월급 받았어요. 엄마 드릴 선물세트를 샀어요. 제일 큰 걸로요.'), tx('She asked for the receipt. She wants to return it and buy me a coat.', '영수증을 달래요. 환불해서 제 코트를 사 주시겠대요.')],
        replies: [
          reply('Lose the receipt.', '영수증은 잃어버린 걸로 해요.', 2, 'What receipt?', '무슨 영수증이요?'),
          reply('You could use a coat.', '코트가 필요하긴 하죠.', 1, 'That is what she said. You two have never even met.', '엄마랑 똑같은 말을 하시네요. 만난 적도 없으시면서.'),
        ],
      },
      {
        lines: [tx('I work the front desk. People shout. Then they say sorry.', '민원 창구에서 일해요. 소리 지르시다가 나중엔 미안하다고 하세요.'), tx('I learned that here. You wait, and the second half comes.', '여기서 배웠어요. 기다리면 뒷말이 나온다는 거.')],
        replies: [
          reply('Same seat next winter?', '내년 겨울에도 이 자리죠?', 2, 'Same seat. Same milk.', '같은 자리, 같은 우유요.'),
          reply('Does anyone cook you ramyeon there?', '거기선 라면 끓여 주는 사람 없어요?', 1, 'No. That is how I know it is only a job.', '없어요. 그래서 거긴 그냥 직장인가 봐요.'),
        ],
      },
    ],
    first: 4,
    later: {
      warm: tx('Minjae leaves his old exam notes by the ramyeon library with a card: "For whoever sits here next."', '민재가 라면 도서관 옆에 옛날 수험서를 두고 갔다. "다음에 이 자리에 앉을 분께."'),
      cool: tx('Minjae nods from the bus stop, coat buttoned to the top.', '민재가 버스 정류장에서 고개를 끄덕인다. 코트 단추를 끝까지 잠근 채로.'),
    },
    ending: {
      warm: tx('At 9:04 a photo arrives on the store phone: a pass list, one name circled. "See you tonight. Banana milk is on me."', '9시 4분, 가게 휴대폰으로 사진 한 장이 왔다. 합격자 명단, 동그라미 친 이름 하나. "오늘 밤에 봐요. 바나나우유는 제가 살게요."'),
      cool: tx('Minjae passed. You hear it from Mr. Park.', '민재는 합격했다. 소식은 박 기사님에게 들었다.'),
    },
  },
  park: {
    id: 'park', name: tx('Mr. Park', '박 기사님'), about: tx('Night taxi driver, 22 years', '22년째 밤을 달리는 택시 기사'), model: 'park', type: TAXI, order: ['coffee', 'kimbap'],
    greetings: [
      tx('Rain means fares. Coffee first, though.', '비 오면 손님이 많지. 그래도 커피가 먼저야.'),
      tx('Still standing? Good. Me too.', '아직 서 있네? 좋아. 나도 그래.'),
      tx('One coffee. For the road, as they say.', '커피 하나. 가는 길에 마시게.'),
      tx('I came at night on purpose. Do not tell my daughter.', '일부러 밤에 왔어. 딸한테는 비밀이야.'),
      tx('Snow. Good for bread, bad for tyres.', '눈이구먼. 빵 굽긴 좋고 운전하긴 나쁘지.'),
    ],
    scenes: [
      {
        lines: [tx('Twenty-two years of nights.', '밤 운전만 22년이야.'), tx('My daughter wants me to stop. Stop and do what?', '딸은 그만두라는데, 그만두고 뭘 하나?')],
        replies: [
          reply('What did you want to do before?', '그전에는 뭐가 하고 싶으셨어요?', 2, '…Bake bread. Do not laugh.', '…빵 굽는 거. 웃지 마.'),
          reply('She worries about you.', '따님이 걱정하시는 거죠.', 1, 'She does. She gets that from her mother.', '그렇지. 엄마를 닮아서.'),
        ],
      },
      {
        lines: [tx('I bought flour today. First time in my life.', '오늘 밀가루를 샀어. 태어나서 처음으로.'), tx('The bread came out like a roof tile.', '빵이 기왓장처럼 나왔더라고.')],
        replies: [
          reply('Bring me the next one.', '다음 건 저한테 가져오세요.', 2, 'You are braver than my family.', '우리 가족보다 용감하구먼.'),
          reply('Every roof needs tiles.', '지붕에는 기왓장도 필요하죠.', 1, 'Ha! I will put it on the car.', '하하! 차 지붕에 올려야겠네.'),
        ],
      },
      {
        lines: [tx('Last fare tonight was my daughter. She did not know it was my cab.', '오늘 마지막 손님이 딸이었어. 내 차인 줄도 모르고 탔더라고.'), tx('We talked the whole way. I think I will drive days from spring.', '가는 내내 얘기했지. 봄부터는 낮에만 몰아 볼까 해.')],
        replies: [
          reply('And the mornings for bread?', '그럼 아침에는 빵을 굽고요?', 2, 'Mornings for bread. You said it, not me.', '아침엔 빵. 내가 아니라 자네가 한 말이야.'),
          reply('The night will miss you.', '밤이 허전하겠어요.', 1, 'The night has you.', '밤에는 자네가 있잖아.'),
        ],
      },
      {
        lines: [tx('I drive days now. The sun is very bright. Nobody warned me.', '이제 낮에만 몰아. 해가 그렇게 밝은 줄 몰랐어. 아무도 안 알려 주더라고.'), tx('I still wake at three. So I bake.', '그래도 새벽 세 시면 눈이 떠져. 그래서 빵을 굽지.')],
        replies: [
          reply('Sell me a loaf every morning.', '매일 아침 하나씩 저한테 파세요.', 2, 'Sell? To you? Do not insult my bread.', '자네한테 돈을 받으라고? 내 빵을 뭘로 보고.'),
          reply('You miss the night.', '밤이 그리우신 거죠.', 1, 'I miss this stool. Do not tell the others.', '이 의자가 그립지. 다른 사람한텐 말하지 마.'),
        ],
      },
      {
        lines: [tx('I signed for a shop today. The empty one, two doors down.', '오늘 가게 계약했어. 두 집 건너 빈 점포.'), tx('Twelve loaves a day. That is all my oven holds.', '하루에 열두 개. 오븐이 그것밖에 안 돼.')],
        replies: [
          reply("I'll take the thirteenth.", '열세 번째 빵은 제가 살게요.', 2, 'There is no thirteenth. …I will make a thirteenth.', '열세 번째는 없어. …하나 더 구워 보지.'),
          reply('What is it called?', '가게 이름은 뭐예요?', 1, 'Roof Tile Bakery. My daughter chose it.', '기왓장 베이커리. 딸이 지었어.'),
        ],
      },
    ],
    first: 3,
    later: {
      warm: tx('At six, the bakery two doors down turns on its light. The first tray has thirteen loaves.', '여섯 시, 두 집 건너 빵집에 불이 켜진다. 첫 판에는 빵이 열세 개다.'),
      cool: tx('A new bakery opens two doors down. The bread looks a little like roof tiles.', '두 집 건너 빵집이 문을 열었다. 빵이 조금 기왓장을 닮았다.'),
    },
    ending: {
      warm: tx('A paper bag hangs on the door at six. Inside: a warm loaf, slightly crooked, and a note. "Not a roof tile."', '여섯 시, 문고리에 종이봉투가 걸려 있다. 안에는 따뜻하고 조금 삐뚤어진 빵과 쪽지 한 장. "이번엔 기왓장 아님."'),
      cool: tx('Mr. Park honks twice as he passes. Spring is close.', '박 기사님이 지나가며 경적을 두 번 울린다. 봄이 가깝다.'),
    },
  },
  sora: {
    id: 'sora', name: tx('Sora', '소라'), about: tx('Assistant manager, last to leave the office', '늘 마지막으로 퇴근하는 대리'), model: 'sora', type: CUSTOMERS[0], order: ['cup', 'tea'],
    greetings: [
      tx('Is anywhere else open? No? Then you are my favourite.', '다른 데는 다 닫았죠? 그럼 여기가 제 단골이에요.'),
      tx('Do not ask what time I left the office.', '몇 시에 퇴근했는지는 묻지 마세요.'),
      tx('I left at six today. Six! I came at midnight anyway.', '오늘 여섯 시에 퇴근했어요. 여섯 시요! 그런데도 이 시간에 왔네요.'),
      tx('It is too hot to be an adult.', '어른 노릇 하기엔 너무 더워요.'),
      tx('I left early. I just walked slowly.', '일찍 나왔어요. 천천히 걸었을 뿐이에요.'),
    ],
    scenes: [
      {
        lines: [tx('I ate dinner at my desk four nights this week.', '이번 주에 나흘이나 자리에서 저녁을 먹었어요.'), tx('This is the first meal I have sat down for.', '제대로 앉아서 먹는 건 이게 처음이에요.')],
        replies: [
          reply('Take your time. No one is waiting.', '천천히 드세요. 아무도 안 기다려요.', 2, 'You have no idea how nice that sounds.', '그 말이 얼마나 좋은지 모르실 거예요.'),
          reply('What do you do there so late?', '그 시간까지 무슨 일을 하세요?', 1, 'I make slides about making fewer slides.', '발표 자료를 줄이자는 발표 자료를 만들어요.'),
        ],
      },
      {
        lines: [tx('I wrote a resignation letter on the back of a receipt.', '영수증 뒤에 사직서를 썼어요.'), tx('Your receipt, actually.', '사실 여기 영수증이에요.')],
        replies: [
          reply('Keep it. You will know when.', '갖고 계세요. 때가 되면 알 거예요.', 2, 'It fits in my phone case. Look.', '휴대폰 케이스에 딱 들어가요. 보세요.'),
          reply('Did it feel good to write?', '쓰니까 시원하던가요?', 1, 'Better than the ramyeon. Sorry.', '라면보다요. 죄송해요.'),
        ],
      },
      {
        lines: [tx('I handed it in. My boss asked for it in a slide.', '냈어요. 부장님이 발표 자료로 달래요.'), tx('I start somewhere smaller next month. It has windows.', '다음 달부터 작은 회사로 가요. 창문이 있대요.')],
        replies: [
          reply('Then this one is a celebration.', '그럼 오늘은 축하 자리네요.', 2, 'Cheers. With barley tea.', '건배해요. 보리차로.'),
          reply('We have windows too.', '여기도 창문은 있는데요.', 1, 'I know. That is where I got the idea.', '알아요. 여기서 생각한 거예요.'),
        ],
      },
      {
        lines: [tx('My new desk is by the window. I watched a whole sunset. At work.', '새 자리가 창가예요. 해 지는 걸 끝까지 봤어요. 회사에서요.'), tx('Then the air conditioning broke and we all went home at four.', '그러다 에어컨이 고장 나서 다 같이 네 시에 퇴근했어요.')],
        replies: [
          reply('What did you do with a whole evening?', '저녁이 통째로 생겨서 뭐 하셨어요?', 2, 'I bought a plant. I named it Overtime.', '화분을 샀어요. 이름은 야근이에요.'),
          reply('It is cooler in here, right?', '여기가 좀 더 시원하죠?', 1, 'It always was.', '늘 그랬어요.'),
        ],
      },
      {
        lines: [tx('An intern started today. She stayed late to impress me.', '오늘 인턴이 왔는데, 잘 보이려고 늦게까지 남아 있더라고요.'), tx('I said the lights go off at six. Then I turned them off myself.', '여섯 시면 불 끈다고 했어요. 그리고 제가 직접 껐어요.')],
        replies: [
          reply('You became the boss you needed.', '대리님께 필요했던 상사가 되셨네요.', 2, '…Do not make me cry over cup noodles.', '…컵라면 앞에서 울리지 마세요.'),
          reply('Did she go home?', '그래서 집에 갔어요?', 1, 'After one more email. Like I used to.', '메일 하나만 더 보내고요. 예전의 저처럼요.'),
        ],
      },
    ],
    first: 3,
    later: {
      warm: tx('A small plant appears by the till. The label says: "Overtime. Needs light and company."', '계산대 옆에 작은 화분이 생겼다. 이름표에는 "야근이. 빛과 친구가 필요함."'),
      cool: tx('They say Sora walks past at six in the evening now. You only hear about it.', '소라는 이제 저녁 여섯 시에 지나간다고 한다. 당신은 전해 듣기만 했다.'),
    },
    ending: {
      warm: tx('Sora leaves a receipt on the counter. On the back: "Resigned from cup noodles at my desk. Not from this seat."', '소라가 계산대에 영수증을 두고 갔다. 뒷면에는 "자리에서 먹는 컵라면은 그만둡니다. 이 자리는 안 그만둬요."'),
      cool: tx('Sora waves through the window on her way to the first train.', '소라가 첫차를 타러 가며 창밖에서 손을 흔든다.'),
    },
  },
  okja: {
    id: 'okja', name: tx('Ms. Okja', '옥자 할머니'), about: tx('Runs the all-night laundry across the road', '길 건너 24시간 빨래방 주인'), model: 'okja', type: GRANNY, order: ['tea', 'bread'],
    greetings: [
      tx('So this is where she runs off to.', '우리 애가 맨날 뛰어가던 데가 여기구먼.'),
      tx('Do not look at my hair. It is the steam.', '머리 보지 마. 스팀 때문이야.'),
      tx('Eat something. It is a holiday.', '뭐 좀 먹어. 명절이잖아.'),
      tx('Tea. And something for the students outside.', '차 하나. 밖에 있는 학생들 줄 것도 하나.'),
    ],
    scenes: [
      {
        lines: [tx('My machines run all night. So do I.', '세탁기가 밤새 돌아. 나도 같이 돌지.'), tx('Dana sleeps in the laundry basket. She says it smells like clouds.', '다나는 빨래 바구니에서 자. 구름 냄새가 난대.')],
        replies: [
          reply('Bring her by any time.', '언제든 데려오세요.', 2, 'She counts your jelly bags from our window.', '우리 창문에서 이 집 젤리를 세고 있다니까.'),
          reply('Is it hard, just the two of you?', '두 분이서만 지내기 힘들지 않으세요?', 1, 'Hard is when it is quiet. It is never quiet.', '조용한 게 힘든 거지. 우리 집은 조용할 틈이 없어.'),
        ],
      },
      {
        lines: [tx('Nobody dries clothes in this heat. They come in for the fan.', '이 더위에 누가 건조기를 돌려. 다들 선풍기 쐬러 오지.'), tx('Dana sells them your ice. She thinks I do not know.', '다나가 이 집 얼음을 사다 팔아. 내가 모르는 줄 알아.')],
        replies: [
          reply('She could run this place.', '이 가게를 맡겨도 되겠는데요.', 2, 'She has already drawn the new sign.', '벌써 새 간판을 그려 놨어.'),
          reply('Should I stop selling her ice?', '얼음을 그만 팔까요?', 1, 'And ruin a good business? Never.', '잘되는 장사를 왜 망쳐? 안 되지.'),
        ],
      },
      {
        lines: [tx('I made songpyeon for two. I always make too many.', '둘이 먹을 송편을 빚었는데, 늘 너무 많이 빚어.'), tx('Her mother called. She comes home in spring, for good.', '애 엄마한테 전화가 왔어. 봄에 아주 들어온대.')],
        replies: [
          reply('Then make too many next year too.', '그럼 내년에도 많이 빚으셔야겠네요.', 2, 'Three people. I will need a bigger pot.', '세 식구라. 더 큰 솥이 필요하겠어.'),
          reply('Does Dana know?', '다나도 알아요?', 1, 'She knew before I did. She listens from behind the dryer.', '나보다 먼저 알았어. 건조기 뒤에서 다 듣거든.'),
        ],
      },
      {
        lines: [tx('Forty years ago I sat that exam with a fever.', '사십 년 전에 나도 열이 나는 채로 그 시험을 봤지.'), tx('I wrote my name and fell asleep. Look, I am fine.', '이름만 쓰고 잠들었어. 봐, 잘만 살잖아.')],
        replies: [
          reply('Can I tell the students that?', '학생들한테 그 얘기 해 줘도 돼요?', 2, 'Tell them twice. Then give them something warm.', '두 번 해 줘. 그리고 따뜻한 것도 하나 쥐여 주고.'),
          reply('What would you have studied?', '붙었으면 무슨 공부를 하셨을까요?', 1, 'Stars. Now I count socks. It is not so different.', '별. 지금은 양말을 세지. 크게 다르지도 않아.'),
        ],
      },
    ],
    first: 0,
    later: {
      warm: tx('Dana has drawn you a staff badge. It says MANAGER, and there is a cat on it.', '다나가 직원 명찰을 그려 줬다. "점장님"이라고 쓰여 있고, 옆에는 고양이가 있다.'),
      cool: tx('Across the road the laundry light is on. A small hand waves.', '길 건너 빨래방에 불이 켜져 있다. 작은 손이 흔들린다.'),
    },
    ending: null,
  },
}

/** What two regulars say when they end up eating side by side. Lines take turns, starting with the first name. */
export const REGULAR_BANTER: { who: [RegularId, RegularId]; lines: Text[] }[] = [
  { who: ['park', 'minjae'], lines: [tx('Student. Your posture is terrible.', '학생. 자세가 그게 뭐야.'), tx('It is the only thing holding me up.', '이게 저를 지탱하는 유일한 힘이에요.'), tx('Here. Half a kimbap. Sit up.', '자, 김밥 반 개. 허리 펴고.')] },
  { who: ['park', 'minjae'], lines: [tx('I drove past the test hall today.', '오늘 시험장 앞을 지나갔어.'), tx('Did it look angry?', '무섭게 생겼던가요?'), tx('It looked like a school. They all do.', '그냥 학교던데. 다 그렇게 생겼어.')] },
  { who: ['park', 'sora'], lines: [tx('You were in my cab once. You slept to Incheon.', '전에 내 차 탔었지. 인천까지 자던데.'), tx('I live in Mapo.', '저 마포 살아요.'), tx('I drove you back. No charge.', '다시 데려다줬지. 공짜로.')] },
  { who: ['park', 'sora'], lines: [tx('Is that your dinner?', '그게 저녁이야?'), tx('It has vegetables. Three of them.', '채소도 있어요. 세 조각이요.'), tx('I have seen bigger confetti.', '색종이도 그것보단 크겠다.')] },
  { who: ['minjae', 'sora'], lines: [tx('Is having a job nice?', '직장 다니면 좋아요?'), tx('Is not having one?', '안 다니면 좋아요?'), tx('…Want half my egg?', '…계란 반 개 드실래요?')] },
  { who: ['minjae', 'sora'], lines: [tx('You are here late.', '늦게까지 계시네요.'), tx('You are here early.', '일찍 오셨네요.'), tx('Same time, then.', '그럼 같은 시간이네요.')] },
  { who: ['okja', 'minjae'], lines: [tx('You. You left one sock in my dryer.', '자네. 우리 건조기에 양말 한 짝 두고 갔어.'), tx('I have been wearing one sock since March.', '저 삼월부터 한 짝만 신고 다녔어요.'), tx('I know. I washed the other twice.', '알아. 그 한 짝만 두 번 빨았어.')] },
  { who: ['okja', 'park'], lines: [tx('Your bread is dry.', '자네 빵은 퍽퍽해.'), tx('You ate four.', '네 개나 드셨으면서.'), tx('I was making sure.', '확인하느라 그랬지.')] },
  { who: ['okja', 'sora'], lines: [tx('That blouse says dry clean only.', '그 블라우스는 드라이클리닝만 해야 돼.'), tx('How can you tell from there?', '거기서 어떻게 아세요?'), tx('Thirty years, dear.', '삼십 년 했어.')] },
]

/** The lost child and her grandmother. */
export const LOST = {
  sob: [tx('Granny…', '할머니…'), tx('She was right here…', '방금까지 여기 있었는데…')],
  kneel: tx('My granny went to buy soap. I only looked at the jelly.', '할머니가 비누 사러 갔는데, 저는 젤리만 잠깐 봤어요.'),
  milk: tx('…Is this one for me?', '…이거 저 주는 거예요?'),
  found: [tx('Dana! I turned around for one second.', '다나야! 잠깐 돌아선 사이에.'), tx('The clerk is nice. I had banana milk.', '알바님 착해. 나 바나나우유 먹었어.'), tx('Then say thank you. Properly.', '그럼 고맙습니다, 해야지. 제대로.'), tx('Thank you!', '고맙습니다!')],
  alone: [tx('Dana! Has nobody been with you?', '다나야! 혼자 있었어?'), tx('It was loud. Nobody heard me.', '시끄러워서 아무도 못 들었어.')],
}

/** Dresses the store and street, and changes what people come in for. */
export type SeasonId = 'spring' | 'heat' | 'chuseok' | 'exam' | 'snow' | 'christmas'
export interface Season { title: Text; intro: Text; wants: ProductId[]; hello: Text[]; patience: number }
export const SEASONS: Record<SeasonId, Season> = {
  spring: {
    title: tx('Cherry blossom', '벚꽃'), intro: tx('Petals blow in every time the door opens. Nobody wants to go home yet.', '문이 열릴 때마다 꽃잎이 들어온다. 다들 아직 집에 가기 싫은가 보다.'), patience: 1.15,
    wants: ['kimbap', 'beer', 'tea', 'sandwich'], hello: [tx('Is there a petal on my face?', '제 얼굴에 꽃잎 붙었어요?'), tx('We walked the whole stream. My feet are finished.', '벚꽃길을 다 걸었어요. 발이 없어진 것 같아요.')],
  },
  heat: {
    title: tx('Tropical night', '열대야'), intro: tx('Still 28 degrees at midnight. Keep the drinks fridge full, because tempers are short.', '자정인데도 28도. 음료 냉장고를 가득 채우세요. 다들 예민하니까.'), patience: 0.85,
    wants: ['coffee', 'tea', 'beer', 'milk', 'tea'], hello: [tx('Can I just stand in front of the fridge?', '냉장고 앞에 잠깐만 서 있어도 돼요?'), tx('My fan is just moving soup around.', '선풍기에서 뜨거운 국물 같은 바람이 나와요.')],
  },
  chuseok: {
    title: tx('Chuseok moon', '한가위 보름달'), intro: tx('The street is empty and the moon is enormous. The people who come in tonight have nowhere to hurry to.', '거리는 텅 비었고 달은 아주 크다. 오늘 오는 사람들은 서두를 곳이 없다.'), patience: 1.3,
    wants: ['dosirak', 'yakgwa', 'soju', 'tea', 'dosirak'], hello: [tx('Everyone asked when I am getting married. So I am here.', '다들 언제 결혼하냐고 해서 여기로 왔어요.'), tx('Happy Chuseok. You did not go home either?', '추석 잘 보내세요. 알바님도 집에 못 가셨어요?')],
  },
  exam: {
    title: tx('The night before the exam', '수능 전날'), intro: tx('Tomorrow the planes stop for the listening test. Tonight the students cannot sleep.', '내일은 듣기 평가 때 비행기도 멈춘다. 오늘 밤 학생들은 잠이 오지 않는다.'), patience: 0.95,
    wants: ['choco', 'coffee', 'kimbap', 'milk', 'warmer'], hello: [tx('No seaweed soup, please. I might slip.', '미역은 안 돼요. 미끄러지면 어떡해요.'), tx('Something sticky, so the answers stick.', '찹쌀떡 같은 거 있어요? 찰싹 붙게요.')],
  },
  snow: {
    title: tx('First snow', '첫눈'), intro: tx('It started at ten. By midnight the whole road is quiet and everybody wants something hot.', '열 시부터 내리기 시작했다. 자정이면 길은 조용해지고 다들 따뜻한 걸 찾는다.'), patience: 1.2,
    wants: ['ramyeon', 'cup', 'warmer', 'ramyeon', 'coffee'], hello: [tx('Did you see? It is snowing!', '봤어요? 눈 와요!'), tx('I promised someone we would meet on the first snow.', '첫눈 오면 만나기로 한 사람이 있는데요.')],
  },
  christmas: {
    title: tx('Christmas Eve', '크리스마스이브'), intro: tx('The cakes across the road sold out at eight. You are the last hope for dessert.', '길 건너 케이크는 여덟 시에 다 팔렸다. 이제 디저트는 이 가게뿐.'), patience: 1.1,
    wants: ['choco', 'bread', 'choco', 'figure', 'milk'], hello: [tx('Any cake left? Any at all?', '케이크 남은 거 있어요? 아무거나요.'), tx('Merry Christmas. You drew the short straw?', '메리 크리스마스. 오늘 당번이세요?')],
  },
}

export type EventId = 'rush' | 'blackout' | 'cat' | 'expiry' | 'delivery' | 'child'

export interface Night {
  title: Text
  intro: Text
  rain: boolean
  parcels: boolean
  alcohol: boolean
  season?: SeasonId
  events: { at: number; id: EventId }[]
  /** Each visit plays the next scene the player has not seen, so none are skipped. */
  visits: { at: number; who: RegularId }[]
}

const later = (season: SeasonId, when: Text, n: Pick<Night, 'rain' | 'events' | 'visits'>): Night => {
  const { title, intro } = SEASONS[season]
  return { title, intro: tx(`${when.en} ${intro.en}`, `${when.ko} ${intro.ko}`), parcels: true, alcohol: true, season, ...n }
}

export const NIGHTS: Night[] = [
  {
    title: tx('The keys', '열쇠'), intro: tx('The day manager leaves you the keys and a sticky note: "You will be fine."', '낮 근무 점장님이 열쇠와 쪽지를 남겼다. "잘할 수 있을 거예요."'),
    rain: false, parcels: false, alcohol: false, events: [], visits: [{ at: 0.3, who: 'minjae' }],
  },
  {
    title: tx('Rain', '비 오는 밤'), intro: tx('It will rain until morning. Watch the floor by the door, and take parcels at the till.', '아침까지 비가 온다. 문 앞 바닥을 조심하고, 계산대에서 택배도 받아 주세요.'),
    rain: true, parcels: true, alcohol: false, events: [{ at: 0.32, id: 'cat' }, { at: 0.5, id: 'expiry' }], visits: [{ at: 0.18, who: 'park' }, { at: 0.58, who: 'minjae' }],
  },
  {
    title: tx('Payday', '월급날'), intro: tx('Payday means dinners, and dinners end here. Check ID for soju and beer.', '월급날엔 회식이 많고, 회식은 여기서 끝난다. 소주와 맥주는 신분증을 확인하세요.'),
    rain: false, parcels: true, alcohol: true, events: [{ at: 0.2, id: 'rush' }, { at: 0.48, id: 'expiry' }, { at: 0.72, id: 'delivery' }], visits: [{ at: 0.36, who: 'sora' }, { at: 0.41, who: 'park' }],
  },
  {
    title: tx('Old wiring', '낡은 배선'), intro: tx('The lights flickered all day. The breaker is in the storeroom, by the door.', '낮부터 불이 깜빡였다. 차단기는 창고 문 옆에 있다.'),
    rain: true, parcels: true, alcohol: true, events: [{ at: 0.42, id: 'blackout' }, { at: 0.55, id: 'expiry' }, { at: 0.6, id: 'child' }, { at: 0.74, id: 'delivery' }], visits: [{ at: 0.16, who: 'minjae' }, { at: 0.21, who: 'sora' }],
  },
  {
    title: tx('Until six', '여섯 시까지'), intro: tx('Your fifth night. Everyone seems to be coming by.', '다섯 번째 밤. 다들 들를 모양이다.'),
    rain: false, parcels: true, alcohol: true, events: [{ at: 0.3, id: 'rush' }, { at: 0.5, id: 'expiry' }, { at: 0.72, id: 'delivery' }],
    visits: [{ at: 0.15, who: 'park' }, { at: 0.42, who: 'sora' }, { at: 0.62, who: 'minjae' }],
  },
  later('spring', tx('A few months on.', '몇 달이 지났다.'), { rain: false, events: [{ at: 0.5, id: 'expiry' }, { at: 0.7, id: 'delivery' }], visits: [{ at: 0.2, who: 'park' }, { at: 0.45, who: 'okja' }] }),
  later('heat', tx('Midsummer.', '한여름.'), { rain: false, events: [{ at: 0.34, id: 'blackout' }, { at: 0.5, id: 'expiry' }], visits: [{ at: 0.18, who: 'sora' }, { at: 0.5, who: 'okja' }] }),
  later('chuseok', tx('Autumn.', '가을.'), { rain: false, events: [{ at: 0.5, id: 'expiry' }, { at: 0.7, id: 'delivery' }], visits: [{ at: 0.3, who: 'minjae' }, { at: 0.34, who: 'okja' }] }),
  later('exam', tx('November.', '십일월.'), { rain: true, events: [{ at: 0.25, id: 'rush' }, { at: 0.5, id: 'expiry' }], visits: [{ at: 0.36, who: 'okja' }, { at: 0.41, who: 'sora' }] }),
  later('snow', tx('One year since you got the keys.', '열쇠를 받은 지 꼭 일 년.'), { rain: false, events: [{ at: 0.18, id: 'rush' }, { at: 0.6, id: 'expiry' }], visits: [{ at: 0.38, who: 'park' }, { at: 0.42, who: 'minjae' }] }),
]
/** The first story ends here. The rest follows the same people over the next year. */
export const CHAPTER_ONE = 5

const ROTATION: SeasonId[] = ['christmas', 'spring', 'exam', 'heat', 'snow', 'chuseok']

/** After the story, every second night has a season and two regulars drop in to eat together. */
export function freeNight(n: number, rng: () => number): Night {
  const extra: EventId = rng() < 0.5 ? 'rush' : 'blackout'
  const season = n % 2 ? ROTATION[Math.floor(n / 2 - NIGHTS.length / 2) % ROTATION.length] : undefined
  const { who } = REGULAR_BANTER[Math.floor(rng() * REGULAR_BANTER.length)]
  const at = 0.3 + rng() * 0.2
  const events: Night['events'] = [{ at: 0.2 + rng() * 0.2, id: extra }, { at: 0.5, id: 'expiry' }, { at: 0.72, id: 'delivery' }]
  if (rng() < 0.35) events.push({ at: 0.58, id: 'child' })
  return {
    title: season ? SEASONS[season].title : tx(`Night ${n}`, `${n}번째 밤`),
    intro: season ? SEASONS[season].intro : tx('No story tonight. Just the store, the street and you.', '오늘은 별일 없는 밤. 가게와 거리, 그리고 당신뿐.'),
    rain: !season && rng() < 0.4, parcels: true, alcohol: true, season, events, visits: [{ at, who: who[0] }, { at: at + 0.04, who: who[1] }],
  }
}

export const nightPlan = (n: number, rng: () => number) => NIGHTS[n - 1] ?? freeNight(n, rng)

export type StepId = 'scan' | 'pay' | 'box' | 'stock' | 'water' | 'wipe'
/** `touch` replaces the text on phones, where there are no keys to press. */
export const TUTORIAL: { id: StepId; text: Text; touch?: Text }[] = [
  { id: 'scan', text: tx('Someone is coming to the till. Look at each item on the counter and press E to scan it.', '손님이 계산대로 와요. 계산대 위 상품을 하나씩 보고 E를 눌러 스캔하세요.'),
    touch: tx('Someone is coming to the till. Tap each item on the counter to scan it.', '손님이 계산대로 와요. 계산대 위 상품을 하나씩 눌러 스캔하세요.') },
  { id: 'pay', text: tx('Take the payment. For cards, look at the card reader and press E. For cash, count the change with keys 1–4, then Enter.', '결제를 받으세요. 카드는 단말기를 보고 E, 현금은 1–4로 거스름돈을 세고 Enter를 누르세요.'),
    touch: tx('Take the payment. For cards, tap the card reader on the left. For cash, tap the notes and coins on the receipt, then hand them over.', '결제를 받으세요. 카드는 왼쪽 단말기를 누르고, 현금은 영수증의 지폐와 동전을 눌러 세어 건네주세요.') },
  { id: 'box', text: tx('Choco cake is almost gone. The storeroom is through the back-left doorway. Take a box of it.', '초코케이크가 거의 다 떨어졌어요. 왼쪽 뒤 창고에서 초코케이크 상자를 가져오세요.') },
  { id: 'stock', text: tx('Carry it to the choco cake shelf and hold E to fill it.', '초코케이크 진열대로 가서 E를 길게 눌러 채우세요.'),
    touch: tx('Carry it to the choco cake shelf, then press and hold the shelf to fill it.', '초코케이크 진열대로 가서 진열대를 길게 눌러 채우세요.') },
  { id: 'water', text: tx('The ramyeon cooker is low on water. Hold E on the white tank to refill it.', '라면 조리기 물이 부족해요. 하얀 물통을 보고 E를 길게 눌러 채우세요.'),
    touch: tx('The ramyeon cooker is low on water. Press and hold the white tank to refill it.', '라면 조리기 물이 부족해요. 하얀 물통을 길게 눌러 채우세요.') },
  { id: 'wipe', text: tx('Someone left a mess at the window seats. Hold E to clear it.', '창가 자리에 치울 것이 있어요. E를 길게 눌러 치우세요.'),
    touch: tx('Someone left a mess at the window seats. Press and hold it to clear it.', '창가 자리에 치울 것이 있어요. 길게 눌러 치우세요.') },
]
