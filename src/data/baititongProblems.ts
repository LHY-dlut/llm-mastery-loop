export const baititongProblems = [
  {
    problemId: 1,
    title: "1. 两数之和",
    slug: "two-sum",
    difficulty: "Easy",
    category: "哈希表",
    tags: ["数组", "哈希表"],
    pattern: "Hash Map",
    source: "baititong",
    keyTrap: "不能使用同一个元素两次；注意返回索引而不是值。",
    solutionIdea: "使用哈希表存储遍历过的元素及其索引，对于当前元素，查找哈希表中是否存在 target - x。"
  },
  {
    problemId: 3,
    title: "3. 无重复字符的最长子串",
    slug: "longest-substring-without-repeating-characters",
    difficulty: "Medium",
    category: "滑动窗口",
    tags: ["字符串", "哈希表", "滑动窗口"],
    pattern: "Sliding Window",
    source: "baititong",
    keyTrap: "left 指针不能简单加一，必须跳到重复字符上次位置之后。",
    solutionIdea: "用哈希表记录字符最后出现的位置，右指针不断向右，如果遇到重复字符且在当前窗口内，左指针跳到其上一次出现位置的右边一个。"
  },
  {
    problemId: 15,
    title: "15. 三数之和",
    slug: "3sum",
    difficulty: "Medium",
    category: "双指针",
    tags: ["数组", "双指针", "排序"],
    pattern: "Two Pointers",
    source: "baititong",
    keyTrap: "必须跳过重复元素，否则会产生重复三元组。先排序是关键。",
    solutionIdea: "排序后，固定一个数，然后用双指针寻找剩下的两个数，使其和为0。"
  },
  {
    problemId: 20,
    title: "20. 有效的括号",
    slug: "valid-parentheses",
    difficulty: "Easy",
    category: "栈",
    tags: ["栈", "字符串"],
    pattern: "Stack",
    source: "baititong",
    keyTrap: "需要考虑栈是否为空，以及遍历完后栈内是否还有多余左括号。",
    solutionIdea: "左括号入栈，右括号出栈并判断是否匹配。"
  },
  {
    problemId: 46,
    title: "46. 全排列",
    slug: "permutations",
    difficulty: "Medium",
    category: "回溯",
    tags: ["数组", "回溯"],
    pattern: "Backtracking",
    source: "baititong",
    keyTrap: "需要用 visited 数组或者直接在路径里判断来去重；回溯时必须撤销选择。",
    solutionIdea: "回溯法生成所有排列，每次从没有选过的数字里挑一个加入路径，到达数组长度时保存结果。"
  }
];
