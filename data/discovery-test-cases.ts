import type { RecommendationTestCase } from "@/data/recommendation-test-cases";
import { parseDiscoveryRequest } from "@/lib/discovery-input";

export const discoveryTestCases:RecommendationTestCase[]=[
  {id:"v4-A",name:"800元送领导",expectation:"稳妥首选通过礼赠Gate，参考单瓶不低于320且不超过800。",input:parseDiscoveryRequest("预算800送领导，不要太俗").input},
  {id:"v4-B",name:"1500元商务",expectation:"所有结果通过高预算商务档位；不能以廉价工业啤酒填数。",input:parseDiscoveryRequest("预算1500，商务宴请").input},
  {id:"v4-C",name:"300元聚会",expectation:"允许高价值啤酒；六人合计不超300。",input:parseDiscoveryRequest("6个人朋友聚会，总预算300，想喝啤酒").input},
  {id:"v4-D",name:"800元明确只看性价比",expectation:"显式价值优先允许低价，不强迫花满预算。",input:parseDiscoveryRequest("预算800但我只想找性价比，啤酒").input},
  {id:"v4-similar",name:"类似1664与福佳",expectation:"推断白啤偏好；宝藏为未喝过的相近风格，不跨品类。",input:parseDiscoveryRequest("我平时喝1664和福佳，预算200，想找类似但更有意思的").input},
  {id:"v4-whisky",name:"只要威士忌",expectation:"所有推荐与替代均为威士忌。",input:parseDiscoveryRequest("只要威士忌，预算500，资深酒友找宝藏").input},
  {id:"v4-ipa",name:"只要IPA",expectation:"全部为IPA；不能用拉格、双倍IPA或别的品类凑数。",input:parseDiscoveryRequest("预算50，只要IPA，找宝藏").input},
];
