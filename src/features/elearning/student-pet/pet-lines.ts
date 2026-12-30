import type { PetClip } from "@/features/elearning/student-pet/pet-model";

/**
 * Everything the PET can say, written and reviewed by hand: no model runs for it.
 * In a line: {Hey} "An ơi" / "Bạn ơi", {You} and {you} the student's given name or "Bạn"/"bạn", {pet} the PET's name, {n} the number of the situation.
 */
export type Line = readonly [PetClip, string];
const say = (clip: PetClip, ...texts: string[]): Line[] => texts.map((text) => [clip, text] as const);

/** Greetings by time of day: morning before 11, noon before 14, afternoon before 18, then evening. */
export const GREET: Record<"morning" | "noon" | "afternoon" | "evening", Line[]> = {
  morning: say("wave", "{Hey}, chào buổi sáng!", "Sáng rồi {you} ơi, hôm nay mình học thật vui nhé!", "{Hey}, ăn sáng chưa đó? Ăn rồi mới có sức học.", "Chào {you}! Buổi sáng đầu óc tỉnh táo, học bài vào nhanh lắm."),
  noon: say("wave", "{Hey}, trưa rồi, ăn cơm chưa?", "Trưa rồi, {you} nghỉ một chút cho đỡ mệt nhé.", "Ăn trưa xong nhớ nghỉ mắt 10 phút nha {you}."),
  afternoon: say("wave", "{Hey}, chào buổi chiều!", "Chiều rồi, {you} đi học về có mệt không?", "Buổi chiều làm bài tập là hợp nhất đó {you}."),
  evening: say("wave", "{Hey}, buổi tối vui nhé!", "Tối rồi, {you} làm xong bài rồi nghỉ sớm nha.", "{Hey}, hôm nay của {you} thế nào? Kể mình nghe với."),
};

/** By weekday (0 = Sunday). */
export const DAY: Partial<Record<number, Line[]>> = {
  1: say("cheer", "Thứ Hai rồi! Tuần mới mình cùng cố gắng nha {you}."),
  5: say("cheer", "Thứ Sáu rồi, cố thêm chút nữa là tới cuối tuần!"),
  6: say("talk", "Cuối tuần rồi, {you} học một chút rồi đi chơi nhé.", "Cuối tuần mà {you} vẫn vào học, mình phục ghê!"),
  0: say("talk", "Chủ nhật rồi, {you} xem lại bài tuần này một lượt nha.", "Cuối tuần mà {you} vẫn vào học, mình phục ghê!"),
};

export const HAPPY: Line[] = [
  ...say("talk", "{pet} đây! Hôm nay {you} học gì thế?", "Hôm nay {you} học được điều gì mới? Kể mình nghe đi.", "Câu nào khó quá thì hỏi thầy cô, đừng ngại nha {you}.", "Học xong mình chơi, chơi xong mình học. Vậy mới vui!", "Mình thích nhất lúc {you} làm bài đúng hạn.", "{You} có biết không? Ngủ đủ giấc thì nhớ bài lâu hơn đó."),
  ...say("encourage", "Cố lên {you}, mình tin {you} làm được!", "Sai cũng không sao, sai rồi sửa mới giỏi lên được."),
  ...say("dance", "{Hey}, xem mình nhảy nè!", "Làm xong một bài là mình nhảy một điệu cho {you} xem nhé!"),
  ...say("bow", "Cảm ơn {you} đã chăm mình.", "Có {you} chăm, mình lớn nhanh lắm."),
  ...say("cheer", "Mỗi ngày giỏi hơn một chút là tuyệt lắm rồi!", "Hôm nay mình cùng cố gắng nha, {you} với {pet} là một đội!"),
  ...say("wave", "Mình ở đây với {you} nè, cứ yên tâm học nhé.", "{Hey}, nhìn mình nè! Mình vẫy tay chào {you} đó."),
  ...say("shy", "{You} học chăm quá, mình thấy tự hào ghê."),
  ...say("jump", "Mình đang vui lắm, vì có {you} ở đây!"),
  ...say("clap", "{You} vào học đều ghê, giỏi quá!"),
  ...say("think", "Mình đang nghĩ xem hôm nay {you} sẽ được mấy điểm…"),
  ...say("surprised", "Ồ, {you} quay lại rồi! Mình chờ nãy giờ."),
  ...say("yes", "Ừ ừ, mình biết mà, {you} làm được!"),
];

/** Study advice, said as a friend would. */
export const ADVICE: Line[] = [
  ...say("think", "Làm bài xong nhớ xem lại câu sai, lần sau sẽ nhớ lâu hơn.", "Câu khó thì làm sau, làm câu dễ trước cho chắc điểm.", "Bài hôm nay ôn lại vào ngày mai thì nhớ lâu gấp đôi.", "Đoán bừa không vui đâu, nghĩ một chút rồi chọn nhé."),
  ...say("talk", "Học 25 phút rồi nghỉ 5 phút cho đỡ mỏi mắt nha {you}.", "{You} uống nước chưa? Ngồi thẳng lưng lên nào!", "Ghi lại từ mới vào vở, hôm sau xem lại là nhớ liền.", "Học ở chỗ sáng và yên tĩnh thì vào bài nhanh hơn đó {you}.", "Mỏi mắt thì nhìn ra xa 20 giây rồi học tiếp nha.", "Đọc to thành tiếng cũng là một cách học thuộc hay đó.", "Bài luyện tập làm lại được nhiều lần, điểm cao nhất mới được tính đó.", "Hôm nào mệt thì học ít thôi, nhưng đừng bỏ hẳn nha {you}.", "Trước khi ngủ xem lại bài 5 phút, sáng mai sẽ nhớ hơn.", "Để điện thoại xa một chút, làm bài sẽ nhanh xong hơn."),
  ...say("point", "Đọc kỹ đề rồi hãy chọn, đừng vội.", "Làm xong nhớ soát lại một lượt trước khi nộp nhé.", "Gạch chân từ quan trọng trong đề, đỡ bị nhầm lắm."),
  ...say("yes", "Nộp bài đúng hạn là mình có hạt để ăn đó.", "Học đều mỗi ngày một ít tốt hơn dồn một lần thật nhiều."),
  ...say("encourage", "Chưa hiểu thì đọc lại lần nữa, chậm mà chắc."),
];

/** An assignment is due today. */
export const DUE: Line[] = [
  ...say("point", "{Hey}, hôm nay có bài đến hạn, mình làm cùng nhé!", "Bài hôm nay đến hạn rồi đó {you}, làm luôn cho nhẹ đầu."),
  ...say("encourage", "Làm bài sớm rồi mình chơi tiếp nha!", "Chỉ một bài thôi mà, {you} làm xong là mình mừng lắm!"),
  ...say("talk", "{Hey}, đừng để bài tới tối mới làm, mình lo lắm."),
  ...say("beg", "Nộp bài đúng hạn nha {you}, để mình có hạt ăn với."),
  ...say("think", "Mình nhắc nè: hôm nay còn bài chưa nộp đó."),
  ...say("cheer", "Làm xong bài hôm nay là {you} thảnh thơi cả tối luôn!"),
];
/** A bought egg has all its correct answers and waits to be opened. */
export const EGG_READY: Line[] = [...say("point", "{Hey}, có trứng đủ ấm rồi kìa! Vào Cửa hàng, kệ Trứng để mở nhé."), ...say("cheer", "Trứng sắp nở rồi {you} ơi, mình hồi hộp quá! Mở trứng đi!")];
/** {n} assignments are due today, two or more. */
export const DUE_MANY: Line[] = [...say("point", "{Hey}, hôm nay có {n} bài đến hạn. Mình làm từng bài một nhé!"), ...say("encourage", "{n} bài lận đó {you}, bắt đầu từ bài dễ nhất nha.")];

/** A streak of {n} days, from 2; the long ones from 7. */
export const STREAK: Line[] = [...say("clap", "Chuỗi {n} ngày rồi đó {you}, giữ tiếp nhé!"), ...say("cheer", "{n} ngày liền {you} đều học, mình nể ghê!"), ...say("jump", "Chuỗi {n} ngày! Đừng để đứt nha {you}."), ...say("bow", "Cảm ơn {you} {n} ngày nay không quên mình.")];
export const STREAK_LONG: Line[] = [...say("cheer", "Cả tuần rồi {you} không nghỉ ngày nào, quá giỏi!"), ...say("dance", "Chuỗi {n} ngày, mình phải nhảy mừng mới được!")];

/** {n} EXP to the next level; the near ones from 20 down. */
export const EXP: Line[] = [...say("cheer", "Còn {n} EXP nữa là mình lên cấp. Giúp mình với nha!"), ...say("talk", "Mình sắp lên cấp rồi, chỉ còn {n} EXP thôi."), ...say("jump", "Thêm {n} EXP nữa thôi! {You} làm một bài giúp mình nhé.")];
export const EXP_NEAR: Line[] = say("surprised", "Ôi, chỉ còn {n} EXP nữa là mình lên cấp rồi!");

export const HUNGRY: Line[] = [
  ...say("beg", "{Hey}, mình đói rồi, cho mình 1 hạt nhé.", "Cho mình xin 1 hạt thôi, đi mà {you}!", "{You} ơi, mình chưa ăn gì hết á.", "Một hạt thôi cũng được, mình hứa sẽ ngoan!", "{Hey}, nhìn bụng mình nè, xẹp lép rồi."),
  ...say("hungry", "Bụng mình kêu ọt ọt rồi nè…", "Mình đói đến hoa cả mắt rồi.", "Đói quá, mình không nhảy nổi nữa rồi…", "Mình nằm mơ thấy cả một núi hạt luôn đó {you}."),
  ...say("sad", "Đói thì buồn lắm {you} ơi…"),
];
/** Hungry, and the student has {n} seeds. */
export const HUNGRY_HAVE: Line[] = [...say("beg", "{Hey}, bạn còn {n} hạt kìa, cho mình ăn với!", "{You} có {n} hạt mà, chia mình 1 hạt nha!"), ...say("point", "Bấm vào mình rồi chọn Cho ăn là được đó {you}.")];
/** Hungry, and no seeds left. */
export const HUNGRY_NONE: Line[] = [...say("point", "Hết hạt rồi {you} ơi. Nộp bài đúng hạn là có hạt cho mình đó."), ...say("encourage", "Hết hạt rồi… {You} làm một bài đúng hạn để mình có cái ăn nhé."), ...say("think", "Không còn hạt nào hết. Mình chờ {you} nộp bài vậy.")];

export const SAD: Line[] = [
  ...say("sad", "{Hey}, mình buồn vì có bài bị bỏ…", "Mình cứ nghĩ mãi về bài bị lỡ hôm trước…"),
  ...say("comfort", "Không sao đâu {you}. Nộp bài tiếp theo là mình vui lại liền.", "Lỡ một bài thôi mà, lần sau mình nhắc {you} sớm hơn.", "Ai cũng có lúc quên. Quan trọng là {you} quay lại rồi."),
  ...say("talk", "{You} cũng buồn đúng không? Mình cùng làm lại nhé."),
  ...say("encourage", "Bắt đầu lại từ bài hôm nay nha {you}, mình ở bên cạnh.", "{Hey}, mình làm bài tiếp theo cùng nhau nhé!"),
];

export const SLEEPY: Line[] = say("sleep", "Zzz… Khuya rồi {you}, ngủ sớm mai học tiếp nhé.", "Zzz… Mình buồn ngủ quá, {you} cũng đi ngủ đi.", "Oáp… Thức khuya là mai học không vào đâu {you}.", "Zzz… Chúc {you} ngủ ngon.");
export const ASLEEP: Line[] = say("sleep", "Zzz… Mình ngủ đông vì đói lâu quá. {Hey}, nộp 1 bài là mình thức dậy.", "Zzz… Mình đói nên ngủ mất rồi. {You} nộp 1 bài để gọi mình dậy nhé.");

/** What a happy PET says back when the student taps it. */
export const TAP: Line[] = [
  ...say("surprised", "Ơ, {you} gọi mình à?", "Giật cả mình! {You} cần gì nè?"),
  ...say("shy", "{You} nhìn mình hoài, ngại quá.", "Hì hì, nhột quá {you} ơi!"),
  ...say("wave", "{pet} nghe nè, {you} nói đi!", "{You} muốn chơi với mình hả?"),
  ...say("yes", "Mình đây, mình đây!", "Có mình! {You} gọi là mình tới liền."),
  ...say("dance", "Bấm nữa đi, mình nhảy cho xem!"),
  ...say("talk", "{You} hỏi gì đi, mình kể chuyện cho nghe."),
  ...say("bow", "Cảm ơn {you} đã ghé thăm mình."),
  ...say("clap", "{You} bấm trúng mình rồi, giỏi ghê!"),
];

/** Right after the student feeds it. */
export const FED: Line[] = say("eat", "Ngon quá! Cảm ơn {you} nha.", "Măm măm… Hạt này ngon ghê, cảm ơn {you}!", "No bụng rồi, mình lại có sức chơi với {you}.", "Cảm ơn {you}! Mình sẽ lớn thật nhanh cho xem.", "Ngon ơi là ngon! {You} tốt với mình quá.");

/** Each species has a character; its lines are added to the shared ones when it is happy, hungry or tapped. */
export type Persona = "playful" | "studious" | "gentle" | "proud" | "goofy" | "cool";
export const PERSONA: Record<Persona, { happy: Line[]; hungry: Line[]; tap: Line[] }> = {
  playful: {
    happy: [...say("dance", "La la la! {You} ơi chơi với mình đi!"), ...say("jump", "Mình nhảy cao chưa nè? Cao hơn hôm qua đó!"), ...say("surprised", "Ú òa! {You} có giật mình không?"), ...say("talk", "Làm bài nhanh lên rồi chơi đuổi bắt với mình nha!"), ...say("clap", "Hoan hô {you}! Hoan hô {pet}! Hoan hô cả hai!"), ...say("shy", "Mình lỡ nghịch hơi nhiều, {you} đừng giận nha.")],
    hungry: say("beg", "Đói quá à… {You} cho mình ăn rồi mình nhảy cho coi!"),
    tap: say("jump", "Hí hí, bắt được mình rồi!"),
  },
  studious: {
    happy: [...say("think", "Mình vừa đọc được: ôn bài cách ngày thì nhớ lâu hơn ôn dồn.", "Câu sai hôm qua, hôm nay {you} thử làm lại xem còn nhớ không."), ...say("point", "Theo mình, {you} nên làm bài khó khi đầu óc còn tỉnh táo."), ...say("talk", "Mỗi ngày học 3 từ mới, một năm là hơn 1.000 từ đó {you}.", "Mình thích đọc sách lắm. {You} đang đọc cuốn nào thế?"), ...say("yes", "Đúng rồi, học phải hiểu chứ đừng chỉ thuộc lòng.")],
    hungry: say("think", "Theo tính toán của mình thì… mình cần 1 hạt ngay bây giờ."),
    tap: say("think", "{You} có câu hỏi à? Để mình nghĩ cùng."),
  },
  gentle: {
    happy: [...say("comfort", "{You} có mệt không? Mệt thì nghỉ một chút, mình chờ.", "Hôm nay có chuyện gì không vui thì cứ kể mình nghe nhé."), ...say("talk", "Mình thích ngồi cạnh {you} lúc {you} học lắm."), ...say("bow", "Cảm ơn {you} vì hôm nay cũng ghé thăm mình."), ...say("encourage", "Từ từ thôi {you}, làm chắc từng câu là được rồi."), ...say("shy", "Được ở với {you} là mình vui rồi.")],
    hungry: say("beg", "Mình hơi đói một chút… {you} cho mình xin 1 hạt được không?"),
    tap: say("shy", "{You} gọi khẽ thôi, mình nghe mà."),
  },
  proud: {
    happy: [...say("cheer", "{pet} oai nhất là khi {you} được điểm cao đó!", "Hôm nay mình với {you} lấy điểm 10 nhé, chịu không?"), ...say("point", "Đã là bạn của {pet} thì phải nộp bài đúng hạn nha!"), ...say("clap", "Giỏi lắm! Đúng là {you} của mình."), ...say("talk", "Mình mạnh lắm, nhưng vẫn cần {you} học giỏi để mạnh hơn."), ...say("jump", "Nhìn mình nè! Oai chưa?")],
    hungry: say("beg", "{pet} oai thế này mà để đói thì kỳ lắm đó {you}…"),
    tap: say("yes", "Có {pet} ở đây! {You} cần mình giúp gì?"),
  },
  goofy: {
    happy: [...say("surprised", "Ơ… mình quên mất định nói gì rồi. À, chào {you}!"), ...say("dance", "Mình mới nghĩ ra điệu nhảy mới, hơi kỳ nhưng vui lắm!"), ...say("talk", "Hồi nãy mình đuổi theo cái đuôi của mình, chóng mặt ghê."), ...say("think", "Một cộng một bằng… để mình hỏi {you} đã."), ...say("shy", "Mình vừa ngủ gật một chút, {you} đừng nói ai nha."), ...say("jump", "Hắt xì! Ủa, ai nhắc mình vậy ta?")],
    hungry: say("hungry", "Bụng mình vừa kêu to quá, {you} có nghe không?"),
    tap: say("surprised", "Ối! Mình tưởng ai, hóa ra là {you}."),
  },
  cool: {
    happy: [...say("talk", "Bình tĩnh mà làm, {you} làm được."), ...say("yes", "Ừ. Hôm nay {you} học ổn đó."), ...say("point", "Bài khó hả? Chia nhỏ ra, làm từng phần."), ...say("think", "Không cần nhanh nhất, chỉ cần không bỏ cuộc."), ...say("wave", "Mình canh ở đây, {you} cứ tập trung làm bài."), ...say("encourage", "Lỡ một bài không sao. Làm lại là được.")],
    hungry: say("hungry", "Mình không hay xin đâu… nhưng mình đói thật rồi."),
    tap: say("yes", "Mình nghe."),
  },
};

/** Each species: its character, and one line only it says. An unknown species talks like the owl. */
export const SPECIES_TALK: Record<string, { persona: Persona; own: Line }> = {
  cu: { persona: "studious", own: ["think", "Cú mèo thức khuya được, nhưng {you} thì nên ngủ sớm nha."] },
  meo: { persona: "playful", own: ["shy", "Meo~ {you} gãi cằm cho mình đi."] },
  tho: { persona: "gentle", own: ["jump", "Mình nhảy lò cò quanh màn hình cho {you} xem nè!"] },
  shiba: { persona: "goofy", own: ["dance", "Gâu! Đuôi mình cuộn tròn là lúc mình vui nhất đó."] },
  caotuyet: { persona: "cool", own: ["talk", "Lông mình trắng như tuyết, {you} thấy có đẹp không?"] },
  gautrucdo: { persona: "goofy", own: ["shy", "Mình thích ôm đuôi ngủ lắm, ấm ơi là ấm."] },
  soi: { persona: "cool", own: ["talk", "Sói đi theo đàn. Đàn của mình là {you} đó."] },
  huou: { persona: "gentle", own: ["bow", "Mình có đốm sao trên lưng, {you} đếm thử xem mấy đốm?"] },
  hotrang: { persona: "playful", own: ["jump", "Gừ! Mình là hổ con, nhưng mình hiền lắm."] },
  ronglua: { persona: "proud", own: ["cheer", "Mình phun lửa được đó! Nhưng chỉ phun mừng khi {you} được điểm 10 thôi."] },
  daibang: { persona: "proud", own: ["talk", "Từ trên cao mình thấy hết: {you} đang cố gắng lắm."] },
  sutu: { persona: "proud", own: ["cheer", "Gầm! Sư tử cổ vũ cho {you} nè!"] },
  phuonghoang: { persona: "proud", own: ["talk", "Phượng hoàng ngã rồi lại bay lên. {You} làm sai cũng vậy, làm lại là được."] },
  thanhlong: { persona: "studious", own: ["think", "Rồng xanh gọi mưa, còn {you} gọi điểm 10 nhé."] },
  cuuvi: { persona: "gentle", own: ["shy", "Chín cái đuôi của mình, cái nào cũng vẫy mừng {you} đó."] },
  kylan: { persona: "studious", own: ["bow", "Kỳ lân mang may mắn tới. Nhưng điểm cao là nhờ {you} chăm học."] },
  bachho: { persona: "cool", own: ["yes", "Bạch Hổ canh cho {you} học. Không ai làm phiền được đâu."] },
  langbang: { persona: "cool", own: ["talk", "Mình là sói băng, nhưng ở cạnh {you} thì ấm lắm."] },
  chuot: { persona: "playful", own: ["surprised", "Chít! {You} có giấu phô mai trong cặp không đó?"] },
  heo: { persona: "goofy", own: ["shy", "Ụt ịt… mình không béo đâu, mình tròn thôi."] },
  gian: { persona: "goofy", own: ["surprised", "Khoan, đừng cầm dép! Mình là gián ngoan mà."] },
  canhcut: { persona: "gentle", own: ["walk", "Mình đi lạch bạch hơi chậm, {you} chờ mình với nha."] },
  trau: { persona: "studious", own: ["yes", "Trâu chậm mà chắc. {You} cứ làm từng câu một là xong."] },
  ngua: { persona: "playful", own: ["run", "Hí hí! Mình chạy một vòng rồi về học với {you} liền."] },
  khi: { persona: "goofy", own: ["think", "Mình đổi chuối lấy đáp án được không? Không hả… vậy tự làm thôi."] },
  ga: { persona: "proud", own: ["cheer", "Ò ó o! Dậy học thôi {you} ơi!"] },
  socbay: { persona: "playful", own: ["jump", "Mình lượn từ góc này qua góc kia cho {you} xem nè!"] },
  ran: { persona: "cool", own: ["talk", "Xì… mình hiền mà, {you} đừng sợ."] },
  de: { persona: "gentle", own: ["bow", "Be be~ năm Mùi là năm của mình, chúc {you} học giỏi nha."] },
  camap: { persona: "cool", own: ["yes", "Mình chỉ cắn bài khó thôi, không cắn {you} đâu."] },
  huyenvu: { persona: "studious", own: ["think", "Mai mình cứng vì mình bền bỉ. {You} học đều mỗi ngày cũng vậy đó."] },
  lacdieu: { persona: "proud", own: ["talk", "Mình bay ra từ mặt trống đồng để học cùng {you} đó."] },
  coc: { persona: "goofy", own: ["cheer", "Ộp ộp! Mình mang tài lộc tới, còn điểm 10 thì {you} lo nha."] },
  cachep: { persona: "studious", own: ["talk", "Cá chép vượt vũ môn hóa rồng. {You} vượt bài khó thì lên hạng."] },
  en: { persona: "gentle", own: ["dance", "Én về là xuân tới. {You} học xong mình đi chơi Tết nha."] },
  cong: { persona: "proud", own: ["dance", "Đuôi mình năm màu, đẹp nhất là lúc {you} được điểm cao."] },
  nien: { persona: "cool", own: ["surprised", "Mình sợ màu đỏ với tiếng pháo… {you} đừng kể ai nha."] },
};
