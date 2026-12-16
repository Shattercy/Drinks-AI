import type { Recipe } from "@/types/ecosystem";
export const classicRecipes: Recipe[] = [
  {id:"gin-tonic",name:"金汤力",base:"金酒",kind:"classic",ingredients:[{name:"金酒（来源使用孟买蓝宝石）",amount:"50 ml",ml:50},{name:"汤力水",amount:"100 ml",ml:100},{name:"青柠",amount:"1 角"}],steps:["杯内加满冰，倒入金酒，挤入青柠汁并放入青柠角。","加入汤力水，轻搅；不要把含气饮料放入摇壶。"],glass:"球形杯",garnish:"青柠角",flavors:["清爽","草本"],substitutions:["其他干金酒可作变体；不同金酒会改变风味。"],difficulty:"简单",source:"https://www.bombaysapphire.com/gin-cocktails/bombay-sapphire-and-tonic/23153/",note:"按品牌官方金汤力版本整理；不是 IBA 标准配方。实际酒精度取决于所用酒标和融冰。"},
  {
    "id": "negroni",
    "name": "尼格罗尼",
    "base": "金酒",
    "kind": "classic",
    "ingredients": [
      {
        "name": "金酒",
        "amount": "30 ml",
        "ml": 30
      },
      {
        "name": "金巴利苦味利口酒",
        "amount": "30 ml",
        "ml": 30
      },
      {
        "name": "甜红味美思",
        "amount": "30 ml",
        "ml": 30
      }
    ],
    "steps": [
      "在装冰的古典杯中加入全部材料。",
      "轻轻搅匀。"
    ],
    "glass": "古典杯",
    "garnish": "半片橙",
    "flavors": [
      "苦感",
      "草本"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "简单",
    "source": "https://iba-world.com/iba-cocktail/negroni/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "daiquiri",
    "name": "代基里",
    "base": "朗姆",
    "kind": "classic",
    "ingredients": [
      {
        "name": "白朗姆",
        "amount": "60 ml",
        "ml": 60
      },
      {
        "name": "青柠汁",
        "amount": "20 ml",
        "ml": 20
      },
      {
        "name": "细砂糖",
        "amount": "2 吧匙"
      }
    ],
    "steps": [
      "先搅拌材料使糖溶解。",
      "加入冰块摇匀，滤入预冷杯。"
    ],
    "glass": "鸡尾酒杯",
    "garnish": "无需装饰",
    "flavors": [
      "酸甜",
      "清爽"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "中等",
    "source": "https://iba-world.com/iba-cocktail/daiquiri/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "dry-martini",
    "name": "干马天尼",
    "base": "金酒",
    "kind": "classic",
    "ingredients": [
      {
        "name": "金酒",
        "amount": "60 ml",
        "ml": 60
      },
      {
        "name": "干味美思",
        "amount": "10 ml",
        "ml": 10
      }
    ],
    "steps": [
      "材料与冰块放入调酒杯搅拌。",
      "滤入预冷杯。"
    ],
    "glass": "马天尼杯",
    "garnish": "柠檬皮油或橄榄",
    "flavors": [
      "草本",
      "浓郁"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "简单",
    "source": "https://iba-world.com/iba-cocktail/dry-martini/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "manhattan",
    "name": "曼哈顿",
    "base": "威士忌",
    "kind": "classic",
    "ingredients": [
      {
        "name": "黑麦威士忌",
        "amount": "50 ml",
        "ml": 50
      },
      {
        "name": "甜红味美思",
        "amount": "20 ml",
        "ml": 20
      },
      {
        "name": "芳香苦精",
        "amount": "1 dash"
      }
    ],
    "steps": [
      "所有材料与冰块搅拌冷却。",
      "滤入预冷杯。"
    ],
    "glass": "鸡尾酒杯",
    "garnish": "鸡尾酒樱桃",
    "flavors": [
      "浓郁",
      "苦感"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "简单",
    "source": "https://iba-world.com/iba-cocktail/manhattan/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "old-fashioned",
    "name": "古典鸡尾酒",
    "base": "威士忌",
    "kind": "classic",
    "ingredients": [
      {
        "name": "波本或黑麦威士忌",
        "amount": "45 ml",
        "ml": 45
      },
      {
        "name": "方糖",
        "amount": "1 块"
      },
      {
        "name": "芳香苦精",
        "amount": "数 dash"
      },
      {
        "name": "水",
        "amount": "数 dash"
      }
    ],
    "steps": [
      "杯内以苦精和少量水润湿方糖，压溶。",
      "加冰、威士忌，轻轻搅匀。"
    ],
    "glass": "古典杯",
    "garnish": "橙皮与樱桃",
    "flavors": [
      "浓郁"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "简单",
    "source": "https://iba-world.com/iba-cocktail/old-fashioned/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "whiskey-sour",
    "name": "威士忌酸",
    "base": "威士忌",
    "kind": "classic",
    "ingredients": [
      {
        "name": "波本威士忌",
        "amount": "45 ml",
        "ml": 45
      },
      {
        "name": "柠檬汁",
        "amount": "25 ml",
        "ml": 25
      },
      {
        "name": "糖浆",
        "amount": "20 ml",
        "ml": 20
      }
    ],
    "steps": [
      "全部材料与冰块摇匀。",
      "滤入杯中，也可用装冰的古典杯。"
    ],
    "glass": "酸酒杯或古典杯",
    "garnish": "橙皮或橙片、樱桃",
    "flavors": [
      "酸甜"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "中等",
    "source": "https://iba-world.com/iba-cocktail/whiskey-sour/",
    "note": "按 IBA 不加可选蛋清的版本整理。配方酒精度取决于实际酒标，不作无依据估算。"
  },
  {
    "id": "margarita",
    "name": "玛格丽特",
    "base": "龙舌兰",
    "kind": "classic",
    "ingredients": [
      {
        "name": "100%龙舌兰酒",
        "amount": "50 ml",
        "ml": 50
      },
      {
        "name": "橙味利口酒",
        "amount": "20 ml",
        "ml": 20
      },
      {
        "name": "青柠汁",
        "amount": "15 ml",
        "ml": 15
      }
    ],
    "steps": [
      "全部材料加冰摇匀。",
      "滤入预冷杯，按喜好做半边盐口。"
    ],
    "glass": "鸡尾酒杯",
    "garnish": "可选半边盐口",
    "flavors": [
      "酸甜",
      "清爽"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "中等",
    "source": "https://iba-world.com/iba-cocktail/margarita/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "sidecar",
    "name": "边车",
    "base": "白兰地",
    "kind": "classic",
    "ingredients": [
      {
        "name": "干邑",
        "amount": "50 ml",
        "ml": 50
      },
      {
        "name": "橙味利口酒",
        "amount": "20 ml",
        "ml": 20
      },
      {
        "name": "柠檬汁",
        "amount": "20 ml",
        "ml": 20
      }
    ],
    "steps": [
      "全部材料加冰摇匀。",
      "滤入预冷杯。"
    ],
    "glass": "鸡尾酒杯",
    "garnish": "无需装饰",
    "flavors": [
      "酸甜",
      "果香"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "中等",
    "source": "https://iba-world.com/iba-cocktail/sidecar/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "espresso-martini",
    "name": "浓缩咖啡马天尼",
    "base": "伏特加",
    "kind": "classic",
    "ingredients": [
      {
        "name": "伏特加",
        "amount": "50 ml",
        "ml": 50
      },
      {
        "name": "甘露咖啡利口酒",
        "amount": "30 ml",
        "ml": 30
      },
      {
        "name": "糖浆",
        "amount": "10 ml",
        "ml": 10
      },
      {
        "name": "浓缩咖啡",
        "amount": "1 份"
      }
    ],
    "steps": [
      "全部材料加冰充分摇匀。",
      "滤入预冷杯。"
    ],
    "glass": "鸡尾酒杯",
    "garnish": "3 颗咖啡豆",
    "flavors": [
      "咖啡",
      "浓郁"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "中等",
    "source": "https://iba-world.com/iba-cocktail/espresso-martini/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "moscow-mule",
    "name": "莫斯科骡子",
    "base": "伏特加",
    "kind": "classic",
    "ingredients": [
      {
        "name": "伏特加",
        "amount": "45 ml",
        "ml": 45
      },
      {
        "name": "姜汁啤酒",
        "amount": "120 ml",
        "ml": 120
      },
      {
        "name": "青柠汁",
        "amount": "10 ml",
        "ml": 10
      }
    ],
    "steps": [
      "在杯内加入冰、伏特加与姜汁啤酒。",
      "加入青柠汁，轻轻搅匀；不摇含气饮料。"
    ],
    "glass": "骡子杯或古典杯",
    "garnish": "青柠片",
    "flavors": [
      "清爽"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "中等",
    "source": "https://iba-world.com/iba-cocktail/moscow-mule/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "mojito",
    "name": "莫吉托",
    "base": "朗姆",
    "kind": "classic",
    "ingredients": [
      {
        "name": "白朗姆",
        "amount": "45 ml",
        "ml": 45
      },
      {
        "name": "青柠汁",
        "amount": "20 ml",
        "ml": 20
      },
      {
        "name": "薄荷",
        "amount": "6 枝"
      },
      {
        "name": "白蔗糖",
        "amount": "2 茶匙"
      },
      {
        "name": "苏打水",
        "amount": "少量并补满"
      }
    ],
    "steps": [
      "薄荷、糖与青柠汁轻压混合。",
      "加少量苏打与冰，倒入朗姆后补苏打水，轻搅。"
    ],
    "glass": "高球杯",
    "garnish": "薄荷枝与青柠片",
    "flavors": [
      "清爽",
      "草本"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "简单",
    "source": "https://iba-world.com/iba-cocktail/mojito/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  },
  {
    "id": "french-75",
    "name": "法式75",
    "base": "金酒",
    "kind": "classic",
    "ingredients": [
      {
        "name": "金酒",
        "amount": "30 ml",
        "ml": 30
      },
      {
        "name": "柠檬汁",
        "amount": "15 ml",
        "ml": 15
      },
      {
        "name": "糖浆",
        "amount": "15 ml",
        "ml": 15
      },
      {
        "name": "香槟",
        "amount": "60 ml",
        "ml": 60
      }
    ],
    "steps": [
      "除香槟外的材料加冰摇匀，滤入杯中。",
      "补入香槟，轻轻搅匀；不摇含气饮料。"
    ],
    "glass": "香槟笛杯",
    "garnish": "无需装饰",
    "flavors": [
      "清爽",
      "酸甜"
    ],
    "substitutions": [
      "替换基酒或配料后属于变体，风味与比例需重新验证。"
    ],
    "difficulty": "中等",
    "source": "https://iba-world.com/iba-cocktail/french-75/",
    "note": "按 IBA 配方整理；所选酒款必须符合配方要求的具体基酒风格。"
  }
];
