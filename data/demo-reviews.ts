import type { Drink } from "@/types/drink";

// Only shown in the labelled experiment. Never feed these into history or scores.
const tastingNotes:Record<string,[string,string,string,string]>={
  "jinga-white":["喜欢麦香后面的那一点柑橘香，很适合我的口味。","清爽是清爽，我还是更偏爱麦香重些的。","我对芫荽的气味比较敏感，下一次想换一款。","跟德式小麦对比，柑橘和芫荽是我记住它的原因。"],
  "whisky-glendronach-12":["最喜欢果干和巧克力的搭配，很有记忆点。","甜润感是有的，但我还在适应木桶香。","果干香不是我喜欢的方向。","我会先闻香草，再慢慢找木桶和果干的层次。"],
  "fenjiu-20":["我喜欢这股干净的粮香。","清香型很有特点，酒精感对我还是偏强。","烈感有点重，我会换别的品类。","对比浓香型，我更想慢慢体会这款的粮香。"],
  "wine-cloudy-bay":["果香和清爽的酸度刚好对我胃口。","果香比较容易认出来，我觉得还可以。","我不习惯这种酸度。","跟另一款长相思对比时，我会先比较酸度和酒体。"],
  "dupont-saison":["果香里带点香料气息，挺特别。","能感受到酵母的味道，偶尔尝尝还行。","香料味我不太习惯。","赛松的乐趣就在果香、酵母和香料的组合。"],
  "bombay-sapphire":["柠檬和花香让我想用它调一杯。","第一次试，花香比我想象中好理解。","我不太喜欢茴香的味道。","调酒前会先闻一闻，留意甘草和茴香的味道。"]
};
export function sampleReviews(drink:Drink) {
  const [a,b,c]=[...new Set(drink.taste_profile.flavor_tags)];
  if(!a || !b) return [];
  const samples=[
    {name:"柚子汽水",stars:5,date:"10 月 16 日",tags:[a,b],text:"一开始冲着"+a+"选的，没想到我最喜欢的反而是"+b+"。下次还会选它。"},
    {name:"周五下班",stars:3,date:"10 月 12 日",tags:[b],text:"朋友很喜欢，我觉得还好。能尝到一点"+b+"，但没到想回购的程度。"},
    {name:"小满",stars:2,date:"10 月 8 日",tags:[a],text:"试了一次才知道，原来我不太喜欢"+a+"这种感觉。"},
    {name:"阿树的杯子",stars:4,date:"9 月 28 日",tags:[b,c||a],text:"跟同类对着尝更有意思。先留意"+b+"，再试着找找"+(c||a)+"，对我来说这是它的记忆点。"}
  ];
  return samples.map((sample,i)=>{
    const text=tastingNotes[drink.id]?.[i];
    if(!text)return sample;
    const tags=drink.taste_profile.flavor_tags.filter(tag=>text.includes(tag));
    return {...sample,text,tags:tags.length?tags:sample.tags};
  });
}
