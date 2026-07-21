import { LeetcodeTask, TheoryTask } from "./types";
import { ML_FOUNDATION_TASKS } from "./data/mlFoundationTopics";

export const PRESET_LEETCODE_TASKS: LeetcodeTask[] = [
  // 1. 哈希表 (Hash Table)
  { id: "lc-1", title: "1. 两数之和 (Two Sum)", category: "哈希表", difficulty: "Easy", status: "Todo" },
  { id: "lc-49", title: "49. 字母异位词分组 (Group Anagrams)", category: "哈希表", difficulty: "Medium", status: "Todo" },
  { id: "lc-128", title: "128. 最长连续序列 (Longest Consecutive Sequence)", category: "哈希表", difficulty: "Medium", status: "Todo" },

  // 2. 双指针 (Two Pointers)
  { id: "lc-283", title: "283. 移动零 (Move Zeroes)", category: "双指针", difficulty: "Easy", status: "Todo" },
  { id: "lc-11", title: "11. 盛最多水的容器 (Container With Most Water)", category: "双指针", difficulty: "Medium", status: "Todo" },
  { id: "lc-15", title: "15. 三数之和 (3Sum)", category: "双指针", difficulty: "Medium", status: "Todo" },
  { id: "lc-42", title: "42. 接雨水 (Trapping Rain Water)", category: "双指针", difficulty: "Hard", status: "Todo" },

  // 3. 滑动窗口 (Sliding Window)
  { id: "lc-3", title: "3. 无重复字符的最长子串 (Longest Substring Without Repeating)", category: "滑动窗口", difficulty: "Medium", status: "Todo" },
  { id: "lc-438", title: "438. 找到字符串中所有字母异位词 (Find All Anagrams)", category: "滑动窗口", difficulty: "Medium", status: "Todo" },

  // 4. 子数组 (Subarrays)
  { id: "lc-560", title: "560. 和为 K 的子数组 (Subarray Sum Equals K)", category: "子数组", difficulty: "Medium", status: "Todo" },
  { id: "lc-239", title: "239. 滑动窗口最大值 (Sliding Window Maximum)", category: "子数组", difficulty: "Hard", status: "Todo" },
  { id: "lc-76", title: "76. 最小覆盖子串 (Minimum Window Substring)", category: "子数组", difficulty: "Hard", status: "Todo" },

  // 5. 普通数组 (Arrays)
  { id: "lc-53", title: "53. 最大子数组和 (Maximum Subarray)", category: "普通数组", difficulty: "Medium", status: "Todo" },
  { id: "lc-56", title: "56. 合并区间 (Merge Intervals)", category: "普通数组", difficulty: "Medium", status: "Todo" },
  { id: "lc-189", title: "189. 轮转数组 (Rotate Array)", category: "普通数组", difficulty: "Medium", status: "Todo" },
  { id: "lc-238", title: "238. 除自身以外数组的乘积 (Product of Array Except Self)", category: "普通数组", difficulty: "Medium", status: "Todo" },
  { id: "lc-41", title: "41. 缺失的第一个正数 (First Missing Positive)", category: "普通数组", difficulty: "Hard", status: "Todo" },

  // 6. 矩阵 (Matrix)
  { id: "lc-73", title: "73. 矩阵置零 (Set Matrix Zeroes)", category: "矩阵", difficulty: "Medium", status: "Todo" },
  { id: "lc-54", title: "54. 螺旋矩阵 (Spiral Matrix)", category: "矩阵", difficulty: "Medium", status: "Todo" },
  { id: "lc-48", title: "48. 旋转图像 (Rotate Image)", category: "矩阵", difficulty: "Medium", status: "Todo" },
  { id: "lc-240", title: "240. 搜索二维矩阵 II (Search a 2D Matrix II)", category: "矩阵", difficulty: "Medium", status: "Todo" },

  // 7. 链表 (Linked List)
  { id: "lc-160", title: "160. 相交链表 (Intersection of Two Linked Lists)", category: "链表", difficulty: "Easy", status: "Todo" },
  { id: "lc-206", title: "206. 反转链表 (Reverse Linked List)", category: "链表", difficulty: "Easy", status: "Todo" },
  { id: "lc-234", title: "234. 回文链表 (Palindrome Linked List)", category: "链表", difficulty: "Easy", status: "Todo" },
  { id: "lc-141", title: "141. 环形链表 (Linked List Cycle)", category: "链表", difficulty: "Easy", status: "Todo" },
  { id: "lc-142", title: "142. 环形链表 II (Linked List Cycle II)", category: "链表", difficulty: "Medium", status: "Todo" },
  { id: "lc-21", title: "21. 合并两个有序链表 (Merge Two Sorted Lists)", category: "链表", difficulty: "Easy", status: "Todo" },
  { id: "lc-2", title: "2. 两数相加 (Add Two Numbers)", category: "链表", difficulty: "Medium", status: "Todo" },
  { id: "lc-19", title: "19. 删除链表的倒数第 N 个结点 (Remove Nth Node From End)", category: "链表", difficulty: "Medium", status: "Todo" },
  { id: "lc-24", title: "24. 两两交换链表中的节点 (Swap Nodes in Pairs)", category: "链表", difficulty: "Medium", status: "Todo" },
  { id: "lc-25", title: "25. K 个一组翻转链表 (Reverse Nodes in k-Group)", category: "链表", difficulty: "Hard", status: "Todo" },
  { id: "lc-138", title: "138. 随机链表的复制 (Copy List with Random Pointer)", category: "链表", difficulty: "Medium", status: "Todo" },
  { id: "lc-148", title: "148. 排序链表 (Sort List)", category: "链表", difficulty: "Medium", status: "Todo" },
  { id: "lc-23", title: "23. 合并 K 个升序链表 (Merge k Sorted Lists)", category: "链表", difficulty: "Hard", status: "Todo" },
  { id: "lc-146", title: "146. LRU 缓存 (LRU Cache)", category: "链表", difficulty: "Medium", status: "Todo" },

  // 8. 二叉树 (Binary Tree)
  { id: "lc-104", title: "104. 二叉树的最大深度 (Max Depth of Binary Tree)", category: "二叉树", difficulty: "Easy", status: "Todo" },
  { id: "lc-226", title: "226. 翻转二叉树 (Invert Binary Tree)", category: "二叉树", difficulty: "Easy", status: "Todo" },
  { id: "lc-101", title: "101. 对称二叉树 (Symmetric Tree)", category: "二叉树", difficulty: "Easy", status: "Todo" },
  { id: "lc-543", title: "543. 二叉树的直径 (Diameter of Binary Tree)", category: "二叉树", difficulty: "Easy", status: "Todo" },
  { id: "lc-102", title: "102. 二叉树的层序遍历 (Level Order Traversal)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-108", title: "108. 将有序数组转换为二叉搜索树 (Convert Sorted Array to BST)", category: "二叉树", difficulty: "Easy", status: "Todo" },
  { id: "lc-98", title: "98. 验证二叉搜索树 (Validate BST)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-230", title: "230. 二叉搜索树中第 K 小的元素 (Kth Smallest Element in BST)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-199", title: "199. 二叉树的右视图 (Binary Tree Right Side View)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-114", title: "114. 二叉树展开为链表 (Flatten Binary Tree to Linked List)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-105", title: "105. 从前序与中序遍历序列构造二叉树 (Construct Tree from Preorder & Inorder)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-437", title: "437. 路径总和 III (Path Sum III)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-236", title: "236. 二叉树的最近公共祖先 (Lowest Common Ancestor)", category: "二叉树", difficulty: "Medium", status: "Todo" },
  { id: "lc-124", title: "124. 二叉树中的最大路径和 (Binary Tree Maximum Path Sum)", category: "二叉树", difficulty: "Hard", status: "Todo" },

  // 9. 图论 (Graph)
  { id: "lc-200", title: "200. 岛屿数量 (Number of Islands)", category: "图论", difficulty: "Medium", status: "Todo" },
  { id: "lc-994", title: "994. 腐烂的橘子 (Rotting Oranges)", category: "图论", difficulty: "Medium", status: "Todo" },
  { id: "lc-207", title: "207. 课程表 (Course Schedule)", category: "图论", difficulty: "Medium", status: "Todo" },
  { id: "lc-208", title: "208. 实现 Trie (前缀树) (Implement Trie)", category: "图论", difficulty: "Medium", status: "Todo" },

  // 10. 回溯 (Backtracking)
  { id: "lc-46", title: "46. 全排列 (Permutations)", category: "回溯", difficulty: "Medium", status: "Todo" },
  { id: "lc-78", title: "78. 子集 (Subsets)", category: "回溯", difficulty: "Medium", status: "Todo" },
  { id: "lc-17", title: "17. 电话号码的字母组合 (Letter Combinations of a Phone Number)", category: "回溯", difficulty: "Medium", status: "Todo" },
  { id: "lc-39", title: "39. 组合总和 (Combination Sum)", category: "回溯", difficulty: "Medium", status: "Todo" },
  { id: "lc-22", title: "22. 括号生成 (Generate Parentheses)", category: "回溯", difficulty: "Medium", status: "Todo" },
  { id: "lc-79", title: "79. 单词搜索 (Word Search)", category: "回溯", difficulty: "Medium", status: "Todo" },
  { id: "lc-131", title: "131. 分割回文串 (Palindrome Partitioning)", category: "回溯", difficulty: "Medium", status: "Todo" },
  { id: "lc-51", title: "51. N 皇后 (N-Queens)", category: "回溯", difficulty: "Hard", status: "Todo" },

  // 11. 分治 (Divide and Conquer)
  { id: "lc-4", title: "4. 寻找两个正序数组的中位数 (Median of Two Sorted Arrays)", category: "分治", difficulty: "Hard", status: "Todo" },

  // 12. 堆 (Heap)
  { id: "lc-215", title: "215. 数组中的第 K 个最大元素 (Kth Largest Element)", category: "堆", difficulty: "Medium", status: "Todo" },
  { id: "lc-347", title: "347. 前 K 个高频元素 (Top K Frequent Elements)", category: "堆", difficulty: "Medium", status: "Todo" },
  { id: "lc-295", title: "295. 数据流的中位数 (Find Median from Data Stream)", category: "堆", difficulty: "Hard", status: "Todo" },

  // 13. 栈 (Stack)
  { id: "lc-20", title: "20. 有效的括号 (Valid Parentheses)", category: "栈", difficulty: "Easy", status: "Todo" },
  { id: "lc-155", title: "155. 最小栈 (Min Stack)", category: "栈", difficulty: "Easy", status: "Todo" },
  { id: "lc-394", title: "394. 字符串解码 (Decode String)", category: "栈", difficulty: "Medium", status: "Todo" },
  { id: "lc-739", title: "739. 每日温度 (Daily Temperatures)", category: "栈", difficulty: "Medium", status: "Todo" },
  { id: "lc-84", title: "84. 柱状图中最大的矩形 (Largest Rectangle in Histogram)", category: "栈", difficulty: "Hard", status: "Todo" },

  // 14. 二分查找 (Binary Search)
  { id: "lc-704", title: "704. 二分查找 (Binary Search)", category: "二分查找", difficulty: "Easy", status: "Todo" },
  { id: "lc-35", title: "35. 搜索插入位置 (Search Insert Position)", category: "二分查找", difficulty: "Easy", status: "Todo" },
  { id: "lc-74", title: "74. 搜索二维矩阵 (Search a 2D Matrix)", category: "二分查找", difficulty: "Medium", status: "Todo" },
  { id: "lc-34", title: "34. 在排序数组中查找元素的第一个和最后一个位置", category: "二分查找", difficulty: "Medium", status: "Todo" },
  { id: "lc-33", title: "33. 搜索旋转排序数组 (Search in Rotated Sorted Array)", category: "二分查找", difficulty: "Medium", status: "Todo" },
  { id: "lc-153", title: "153. 寻找旋转排序数组中的最小值", category: "二分查找", difficulty: "Medium", status: "Todo" },

  // 15. 贪心算法 (Greedy)
  { id: "lc-121", title: "121. 买卖股票的最佳时机 (Best Time to Buy & Sell Stock)", category: "贪心算法", difficulty: "Easy", status: "Todo" },
  { id: "lc-55", title: "55. 跳跃游戏 (Jump Game)", category: "贪心算法", difficulty: "Medium", status: "Todo" },
  { id: "lc-45", title: "45. 跳跃游戏 II (Jump Game II)", category: "贪心算法", difficulty: "Medium", status: "Todo" },
  { id: "lc-763", title: "763. 划分字母区间 (Partition Labels)", category: "贪心算法", difficulty: "Medium", status: "Todo" },

  // 16. 动态规划 (Dynamic Programming)
  { id: "lc-70", title: "70. 爬楼梯 (Climbing Stairs)", category: "动态规划", difficulty: "Easy", status: "Todo" },
  { id: "lc-118", title: "118. 杨辉三角 (Pascal's Triangle)", category: "动态规划", difficulty: "Easy", status: "Todo" },
  { id: "lc-198", title: "198. 打家劫舍 (House Robber)", category: "动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-279", title: "279. 完全平方数 (Perfect Squares)", category: "动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-300", title: "300. 最长递增子序列 (Longest Increasing Subsequence)", category: "动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-322", title: "322. 零钱兑换 (Coin Change)", category: "动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-139", title: "139. 单词拆分 (Word Break)", category: "动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-416", title: "416. 分割等和子集 (Partition Equal Subset Sum)", category: "动态规划", difficulty: "Medium", status: "Todo" },

  // 17. 多维动态规划 (Multi-dimensional DP)
  { id: "lc-62", title: "62. 不同路径 (Unique Paths)", category: "多维动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-64", title: "64. 最小路径和 (Minimum Path Sum)", category: "多维动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-5", title: "5. 最长回文子串 (Longest Palindromic Substring)", category: "多维动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-1143", title: "1143. 最长公共子序列 (Longest Common Subsequence)", category: "多维动态规划", difficulty: "Medium", status: "Todo" },
  { id: "lc-72", title: "72. 编辑距离 (Edit Distance)", category: "多维动态规划", difficulty: "Hard", status: "Todo" },

  // 18. 技巧 (Tricks / Binary Manipulation)
  { id: "lc-136", title: "136. 只出现一次的数字 (Single Number)", category: "技巧", difficulty: "Easy", status: "Todo" },
  { id: "lc-169", title: "169. 多数元素 (Majority Element)", category: "技巧", difficulty: "Easy", status: "Todo" },
  { id: "lc-75", title: "75. 颜色分类 (Sort Colors)", category: "技巧", difficulty: "Medium", status: "Todo" },
  { id: "lc-31", title: "31. 下一个排列 (Next Permutation)", category: "技巧", difficulty: "Medium", status: "Todo" },
  { id: "lc-287", title: "287. 寻找重复数 (Find the Duplicate Number)", category: "技巧", difficulty: "Medium", status: "Todo" }
];

/** 宗师训练路线：机器学习基础先于深度学习与 LLM */
export const GRANDMASTER_TRACKS: { name: string; trackId: string; description: string; tasks: TheoryTask[] }[] = [
  {
    name: "机器学习基础",
    trackId: "ml_foundations",
    description: "传统机器学习、模型评估、特征工程与常见面试题",
    tasks: ML_FOUNDATION_TASKS,
  },
  {
    name: "Transformer 与基础架构",
    trackId: "llm_fundamentals",
    description: "Attention, MHA/MQA/GQA, Position Encoding, LayerNorm, Residuals",
    tasks: [
      { id: "gm-ffn", title: "FFN 激活函数演进 (ReLU/GELU/SwiGLU) 与 GLU 变体原理", category: "Transformer 架构", status: "Todo" },
      { id: "gm-prenorm", title: "Pre-Norm vs Post-Norm 训练稳定性与梯度分析", category: "Transformer 架构", status: "Todo" },
      { id: "gm-residual", title: "残差连接的数学直觉: 恒等映射与梯度高速公路", category: "Transformer 架构", status: "Todo" },
      { id: "gm-crossattn", title: "Cross-Attention 与 Self-Attention 差异及 Encoder-Decoder 架构", category: "Transformer 架构", status: "Todo" },
      { id: "gm-posembed", title: "绝对位置编码 vs 相对位置编码: Sinusoidal, Learned, RoPE, ALiBi", category: "Transformer 架构", status: "Todo" },
      { id: "gm-layernorm", title: "LayerNorm vs BatchNorm vs RMSNorm: 数学推导与实现差异", category: "Transformer 架构", status: "Todo" },
      { id: "gm-dropout", title: "Dropout 在 Transformer 中的位置: Attention Dropout vs Residual Dropout", category: "Transformer 架构", status: "Todo" },
      { id: "gm-init", title: "Transformer 权重初始化策略: Xavier, Kaiming, 小方差初始化", category: "Transformer 架构", status: "Todo" },
    ],
  },
  {
    name: "LLaMA 家族",
    trackId: "llama_family",
    description: "LLaMA 1/2/3 架构演进、设计决策与 Scaling",
    tasks: [
      { id: "gm-llama1", title: "LLaMA 1 设计哲学: 小模型+大数据 vs Chinchilla Optimal", category: "Transformer 架构", status: "Todo" },
      { id: "gm-llama2", title: "LLaMA 2 架构: RMSNorm + SwiGLU + RoPE 组合与 40% 更多数据", category: "Transformer 架构", status: "Todo" },
      { id: "gm-llama3", title: "LLaMA 3 改进: 128K vocab + GQA + 15T tokens 训练细节", category: "Transformer 架构", status: "Todo" },
      { id: "gm-gqa", title: "GQA (Grouped Query Attention): KV head 共享与显存节省计算", category: "LLM 推理优化", status: "Todo" },
      { id: "gm-swiglu", title: "SwiGLU 激活函数数学推导与 FFN 维度计算", category: "Transformer 架构", status: "Todo" },
      { id: "gm-rmsnorm", title: "RMSNorm 前向与反向推导: 相比 LayerNorm 的计算优势", category: "Transformer 架构", status: "Todo" },
    ],
  },
  {
    name: "DeepSeek 家族与 MoE",
    trackId: "deepseek_family",
    description: "MoE, Shared Expert, MLA, Multi-Token Prediction, FP8 Training",
    tasks: [
      { id: "gm-moe", title: "MoE 核心: Top-k gating, load balancing loss, expert capacity", category: "LLM 预训练", status: "Todo" },
      { id: "gm-shared-expert", title: "DeepSeek-V2 Shared Expert: 共享专家与路由专家的设计原因", category: "LLM 预训练", status: "Todo" },
      { id: "gm-mla", title: "MLA (Multi-Head Latent Attention): 低秩 KV 压缩完整推导", category: "LLM 推理优化", status: "Todo" },
      { id: "gm-mtp", title: "Multi-Token Prediction: 训练目标、加速原理与推测解码关系", category: "LLM 预训练", status: "Todo" },
      { id: "gm-fp8", title: "FP8 混合精度训练: 缩放因子、累加精度与溢出处理", category: "LLM 预训练", status: "Todo" },
      { id: "gm-aux-loss", title: "MoE 辅助损失函数设计: Load Balance + Z-Loss 组合", category: "LLM 预训练", status: "Todo" },
      { id: "gm-moe-infer", title: "MoE 推理优化: expert parallelism, batch size 对 MoE 效率的影响", category: "LLM 推理优化", status: "Todo" },
    ],
  },
  {
    name: "预训练与数据工程",
    trackId: "pretraining_cpt",
    description: "Tokenizer, Data Pipeline, Scaling Laws, DDP/DeepSpeed, Checkpointing",
    tasks: [
      { id: "gm-tokenizer", title: "BPE/Unigram/WordPiece 分词器对比: 算法原理与实现", category: "LLM 预训练", status: "Todo" },
      { id: "gm-datapipeline", title: "大规模预训练数据 Pipeline: 去重、过滤、配比、毒性检测", category: "LLM 预训练", status: "Todo" },
      { id: "gm-scaling", title: "Scaling Laws: Kaplan vs Chinchilla 定律及算力最优推导", category: "LLM 预训练", status: "Todo" },
      { id: "gm-3dparallel", title: "3D Parallelism: DP+TP+PP 通信量分析、气泡率与策略", category: "LLM 预训练", status: "Todo" },
      { id: "gm-zeero", title: "DeepSpeed ZeRO 1/2/3: 优化器状态、梯度、参数分片原理", category: "LLM 预训练", status: "Todo" },
      { id: "gm-checkpoint", title: "梯度检查点 (Activation Checkpointing): 时间换空间的 trade-off 分析", category: "LLM 预训练", status: "Todo" },
      { id: "gm-flash", title: "FlashAttention 1/2/3: SRAM tiling, online softmax, 反向传播优化", category: "LLM 推理优化", status: "Todo" },
      { id: "gm-dataloader", title: "大规模训练 DataLoader: 异步预取、在线 tokenization、数据分片", category: "LLM 预训练", status: "Todo" },
    ],
  },
  {
    name: "SFT 与模型合并",
    trackId: "sft_merging",
    description: "SFT data curation, LoRA/QLoRA/DoRA, model merging, continued pretraining",
    tasks: [
      { id: "gm-sftdata", title: "SFT 数据构造: 质量过滤、多样性、格式设计 (ChatML/ShareGPT)", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-lora", title: "LoRA 完整推导: 低秩分解、alpha 缩放、A/B 初始化策略", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-qlora", title: "QLoRA: NF4 量化 + Double Quantization + Paged Optimizer 原理", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-dora", title: "DoRA (Weight-Decomposed LoRA): 幅度+方向分解改进", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-merge", title: "Model Merging: SLERP/TIES/DARE 合并算法与权重冲突解决", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-cpt", title: "Continued Pretraining: 领域知识注入、灾难性遗忘与数据配比", category: "LLM 预训练", status: "Todo" },
      { id: "gm-pack", title: "训练数据 Packing: 样本拼接、attention mask 设计与效率分析", category: "LLM 微调与对齐", status: "Todo" },
    ],
  },
  {
    name: "强化学习基础",
    trackId: "rl_foundations",
    description: "MDP, Value Functions, Policy Gradient, PPO, GAE",
    tasks: [
      { id: "gm-mdp", title: "MDP 形式化: State/Action/Reward/Transition/Discount 完整定义", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-value", title: "Value Function & Q-Function: Bellman Equation 推导", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-pg", title: "Policy Gradient 定理: REINFORCE 推导与方差问题", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-gae", title: "GAE (Generalized Advantage Estimation): lambda 参数与 bias-variance trade-off", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-ppo-clip", title: "PPO-Clip: surrogate objective + clipping ratio + multi-epoch 训练", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-kl-penalty", title: "KL 散度约束: 前向 KL vs 反向 KL vs JS 散度在 RL 中的应用", category: "LLM 微调与对齐", status: "Todo" },
    ],
  },
  {
    name: "后训练与对齐",
    trackId: "post_training_rl",
    description: "RLHF, DPO, GRPO, R1/DeepSeek-R1, distillation, reward modeling",
    tasks: [
      { id: "gm-rlhf", title: "RLHF 三阶段流程: SFT→RM→PPO 完整推导与工程实现", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-dpo", title: "DPO 推导: Bradley-Terry→最优策略→隐式奖励→损失函数完整链", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-ipo", title: "IPO (Identity Preference Optimization): 解决 DPO overfitting 的改进", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-orpo", title: "ORPO: 单阶段偏好对齐，无需参考模型的简化方案", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-grpo", title: "GRPO: Group Relative Policy Optimization 原理与 DeepSeek-R1 实践", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-r1", title: "DeepSeek-R1: 纯 RL 推理涌现、Aha Moment、冷启动数据策略", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-distill", title: "知识蒸馏: logit-based, feature-based, 在线蒸馏与 R1 蒸馏实践", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-reward-hack", title: "Reward Hacking: 典型案例、根因分析与防御策略", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-prefdata", title: "偏好数据构造: 对比对质量、标签噪声、多维偏好标注", category: "LLM 微调与对齐", status: "Todo" },
    ],
  },
  {
    name: "Agent 与 RAG 工程",
    trackId: "agent_engineering",
    description: "LangGraph, Tool Calling, Memory, MCP, RAG, Evaluation",
    tasks: [
      { id: "gm-langgraph", title: "LangGraph: StateGraph, conditional edges, checkpointing, subgraphs", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-mcp", title: "MCP (Model Context Protocol): 协议设计、Server/Client 实现", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-toolcall", title: "Tool Calling 实现: function calling JSON Schema、并行调用与错误处理", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-memory", title: "Agent Memory: short-term/working/long-term 三层记忆架构", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-agent-eval", title: "Agent 评测体系: 任务成功率、工具准确率、轨迹质量、端到端延迟", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-rag-chunk", title: "RAG Chunking 策略: recursive, semantic, sentence-window 对比", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-retrieval", title: "检索增强: DPR, ColBERT, HyDE, multi-vector 检索对比", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-rerank", title: "Reranking: cross-encoder, Cohere, BGE-reranker 与延迟分析", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-humanloop", title: "Human-in-the-loop: 审批节点、中断恢复、人工标注反馈循环", category: "RAG 与向量数据库", status: "Todo" },
    ],
  },
  {
    name: "项目实战",
    trackId: "project_drill",
    description: "End-to-end projects: DeepResearch, Agentic RL, multimodal, deployment",
    tasks: [
      { id: "gm-deepresearch", title: "DeepResearch 复现: multi-step retrieval + synthesis + citation", category: "RAG 与向量数据库", status: "Todo" },
      { id: "gm-agentic-rl", title: "Agentic RL 项目: GRPO + tool-use reward 端到端训练循环", category: "LLM 微调与对齐", status: "Todo" },
      { id: "gm-vllm-deploy", title: "vLLM 部署实战: PagedAttention, continuous batching, 吞吐优化", category: "LLM 推理优化", status: "Todo" },
      { id: "gm-serve-scale", title: "LLM 服务化: Triton Inference Server, TensorRT-LLM, 量化部署", category: "LLM 推理优化", status: "Todo" },
      { id: "gm-multimodal", title: "多模态 LLM: ViT+LLM 架构, 视觉 token 压缩, Qwen-VL 分析", category: "Transformer 架构", status: "Todo" },
    ],
  },
];

export const TOTAL_GRANDMASTER_TOPICS = GRANDMASTER_TRACKS.reduce((sum, t) => sum + t.tasks.length, 0);

// ── 外部资料源 1: llm_interview_note (wdndev) ──
// https://github.com/wdndev/llm_interview_note
// 覆盖 LLM 基础、训练、推理、RAG、Agent、评测

export const LLM_INTERVIEW_NOTE_TOPICS: TheoryTask[] = [
  // Transformer 深入
  { id: "lin-encdec", title: "Encoder-Decoder vs Decoder-Only 架构对比与选型", category: "Transformer 架构", status: "Todo" },
  { id: "lin-gradflow", title: "Transformer 梯度流分析: 残差连接与 LayerNorm 的梯度传播", category: "Transformer 架构", status: "Todo" },
  { id: "lin-posembed-survey", title: "位置编码综述: Sinusoidal/Learned/Relative/RoPE/ALiBi 完整对比", category: "Transformer 架构", status: "Todo" },
  { id: "lin-mqa-gqa", title: "MQA vs GQA vs MHA: KV cache 压缩率与精度 trade-off", category: "LLM 推理优化", status: "Todo" },

  // 训练
  { id: "lin-mlp-memory", title: "Transformer 显存估算: 参数/梯度/优化器状态/激活值的精确计算", category: "LLM 预训练", status: "Todo" },
  { id: "lin-mixed-precision", title: "混合精度训练: FP16/BF16/FP8 的数值稳定性与 loss scaling", category: "LLM 预训练", status: "Todo" },
  { id: "lin-communication", title: "分布式训练通信: AllReduce/AllGather/ReduceScatter 与通信量计算", category: "LLM 预训练", status: "Todo" },
  { id: "lin-pipeline", title: "流水线并行: GPipe vs 1F1B vs Interleaved 1F1B 气泡率分析", category: "LLM 预训练", status: "Todo" },
  { id: "lin-tensor-parallel", title: "张量并行: MLP 列切分 + Attention 头切分的通信模式", category: "LLM 预训练", status: "Todo" },

  // 推理优化
  { id: "lin-kvcache-calc", title: "KV Cache 显存精确计算公式与不同精度下的对比", category: "LLM 推理优化", status: "Todo" },
  { id: "lin-pagedattn", title: "PagedAttention: 虚拟内存分页管理 KV cache 的原理与实现", category: "LLM 推理优化", status: "Todo" },
  { id: "lin-spec-dec", title: "推测解码 (Speculative Decoding): draft model + target model 加速原理", category: "LLM 推理优化", status: "Todo" },
  { id: "lin-quant-method", title: "量化方法对比: GPTQ/AWQ/GGUF/SmoothQuant 的数学原理", category: "LLM 推理优化", status: "Todo" },
  { id: "lin-cont-batch", title: "Continuous Batching: 动态批处理与请求调度策略", category: "LLM 推理优化", status: "Todo" },

  // SFT / RLHF
  { id: "lin-sft-loss", title: "SFT 损失函数: 仅计算 response 部分的 cross-entropy 实现", category: "LLM 微调与对齐", status: "Todo" },
  { id: "lin-rlhf-flow", title: "RLHF 完整流程: 数据收集→RM训练→PPO微调的工程实现细节", category: "LLM 微调与对齐", status: "Todo" },
  { id: "lin-rm-design", title: "Reward Model 设计: 架构选择、训练数据规模、过拟合问题", category: "LLM 微调与对齐", status: "Todo" },
  { id: "lin-ppotrain", title: "PPO 在 LLM 训练中的实现: 4 个模型 (Actor/Ref/Critic/RM) 协同", category: "LLM 微调与对齐", status: "Todo" },

  // RAG
  { id: "lin-rag-arch", title: "RAG 系统架构: Query→Retrieval→Augmentation→Generation 完整流程", category: "RAG 与向量数据库", status: "Todo" },
  { id: "lin-embed-model", title: "Embedding 模型选型: BGE/GTE/E5 系列与 MTEB 评测指标", category: "RAG 与向量数据库", status: "Todo" },
  { id: "lin-rag-advanced", title: "Advanced RAG: Small-to-Big, Sentence Window, 自动合并检索", category: "RAG 与向量数据库", status: "Todo" },
  { id: "lin-self-rag", title: "Self-RAG: 自反思检索增强生成的训练与推理流程", category: "RAG 与向量数据库", status: "Todo" },
  { id: "lin-crag", title: "Corrective RAG: 检索后校验+知识精炼的改进方案", category: "RAG 与向量数据库", status: "Todo" },

  // Agent
  { id: "lin-agent-arch", title: "LLM Agent 架构: Planning/Tool Use/Memory/Reflection 四模块", category: "RAG 与向量数据库", status: "Todo" },
  { id: "lin-react", title: "ReAct 模式: Reasoning + Acting 交替循环的理论与实现", category: "RAG 与向量数据库", status: "Todo" },
  { id: "lin-plan-exec", title: "Plan-and-Execute: 先规划后执行 vs 边推理边行动的对比", category: "RAG 与向量数据库", status: "Todo" },
  { id: "lin-multiagent", title: "Multi-Agent 协作: 角色分工、消息传递、任务分解与整合", category: "RAG 与向量数据库", status: "Todo" },

  // 评测
  { id: "lin-eval-metrics", title: "LLM 评测体系: PPL/BLEU/ROUGE/BERTScore/Human Eval 对比", category: "LLM 预训练", status: "Todo" },
  { id: "lin-eval-bench", title: "主要评测基准: MMLU/GSM8K/HumanEval/MT-Bench/AlpacaEval 详解", category: "LLM 预训练", status: "Todo" },
  { id: "lin-hallucination", title: "幻觉检测与缓解: 检索增强、事实性校验、不确定性量化", category: "LLM 微调与对齐", status: "Todo" },

  // Prompt
  { id: "lin-prompt-eng", title: "Prompt Engineering 核心: Few-shot/CoT/ToT/ReAct 完整技术栈", category: "LLM 微调与对齐", status: "Todo" },
  { id: "lin-icl", title: "In-Context Learning 原理: 为什么示例能改变模型行为", category: "LLM 微调与对齐", status: "Todo" },
];

// ── 外部资料源 2: LLM-Algorithm-Intern-Guide (Junvate) ──
// https://github.com/Junvate/LLM-Algorithm-Intern-Guide
// 覆盖面广，话题偏向面试实战

export const ALGORITHM_INTERN_GUIDE_TOPICS: TheoryTask[] = [
  // 模型结构
  { id: "aig-norm-position", title: "Normalization 位置全解: Post-LN/Pre-LN/Sandwich-LN/DeepNorm 差异", category: "Transformer 架构", status: "Todo" },
  { id: "aig-expert-parallel", title: "Expert Parallelism + MoE: 专家并行策略与负载均衡算法", category: "LLM 预训练", status: "Todo" },
  { id: "aig-longcontext", title: "长上下文扩展: Position Interpolation/NTK-aware/YaRN 方法对比", category: "LLM 推理优化", status: "Todo" },
  { id: "aig-sliding-window", title: "Sliding Window Attention + GQA 组合的显存与计算分析", category: "LLM 推理优化", status: "Todo" },

  // 训练
  { id: "aig-loss-curve", title: "Loss Spike 诊断: 学习率、数据质量、梯度裁剪的排查方法", category: "LLM 预训练", status: "Todo" },
  { id: "aig-data-mixture", title: "数据混合比例: Domain weight、退火策略与数据 curriculum", category: "LLM 预训练", status: "Todo" },
  { id: "aig-overfitting", title: "LLM 过拟合检测: training loss vs validation loss 的解读", category: "LLM 预训练", status: "Todo" },

  // 对齐
  { id: "aig-spin", title: "SPIN (Self-Play Fine-Tuning): 自我博弈增强对齐的原理", category: "LLM 微调与对齐", status: "Todo" },
  { id: "aig-kto", title: "KTO (Kahneman-Tversky Optimization): 无需偏好的对齐方法", category: "LLM 微调与对齐", status: "Todo" },
  { id: "aig-simpo", title: "SimPO: 以序列平均对数概率为隐式奖励的简化 DPO", category: "LLM 微调与对齐", status: "Todo" },
  { id: "aig-alignment-survey", title: "对齐方法全景: PPO/DPO/ORPO/SimPO/KTO/SPIN 完整对比", category: "LLM 微调与对齐", status: "Todo" },
  { id: "aig-constitutional", title: "Constitutional AI: 规则约束+AI反馈的安全对齐框架", category: "LLM 微调与对齐", status: "Todo" },

  // 推理
  { id: "aig-earlyexit", title: "Early Exit 推理: 动态提前退出机制与置信度阈值设计", category: "LLM 推理优化", status: "Todo" },
  { id: "aig-sglang", title: "SGLang: RadixAttention 前缀缓存与结构化生成", category: "LLM 推理优化", status: "Todo" },
  { id: "aig-medusa", title: "Medusa: 多头推测解码的候选 token 生成与验证策略", category: "LLM 推理优化", status: "Todo" },
  { id: "aig-powerinfer", title: "PowerInfer: 热神经元/冷神经元分离的消费级 GPU 推理", category: "LLM 推理优化", status: "Todo" },

  // 面试常见理论题
  { id: "aig-attn-why", title: "面试题: 为什么 Transformer 用点积注意力而不是加性注意力", category: "Transformer 架构", status: "Todo" },
  { id: "aig-softmax-temp", title: "面试题: Softmax 温度系数的作用与推理时的调参策略", category: "Transformer 架构", status: "Todo" },
  { id: "aig-gelu-why", title: "面试题: GELU vs ReLU 在大模型中的选择原因", category: "Transformer 架构", status: "Todo" },
  { id: "aig-warmup", title: "面试题: 学习率 Warmup 的必要性与 Transformer 训练稳定性", category: "LLM 预训练", status: "Todo" },
  { id: "aig-gradient-clip", title: "面试题: 梯度裁剪的原理、阈值选择与对训练的影响", category: "LLM 预训练", status: "Todo" },
  { id: "aig-beam-search", title: "面试题: Beam Search vs Sampling vs Top-p/Top-k 的生成策略对比", category: "LLM 推理优化", status: "Todo" },
  { id: "aig-cot-reasoning", title: "面试题: CoT 推理的原理、效果边界与长度偏差问题", category: "LLM 微调与对齐", status: "Todo" },
  { id: "aig-data-contam", title: "面试题: 训练数据污染检测方法与评测集去重策略", category: "LLM 预训练", status: "Todo" },
];

export const ALL_EXTERNAL_TOPICS = [
  ...LLM_INTERVIEW_NOTE_TOPICS,
  ...ALGORITHM_INTERN_GUIDE_TOPICS,
];

export const PRESET_THEORY_TASKS: TheoryTask[] = [
  // 深度学习与基础理论
  { id: "th-backprop", title: "反向传播算法 (Backpropagation) 链式法则数学推导", category: "深度学习基础", status: "Todo" },
  { id: "th-optimizers", title: "常见优化器原理 (SGD, Adam, AdamW) 及其公式对比", category: "深度学习基础", status: "Todo" },
  { id: "th-regularization", title: "权重衰减 (L2 正则化)、Dropout 与 Batch Normalization 机制", category: "深度学习基础", status: "Todo" },

  // Transformer 架构专题
  { id: "th-attention", title: "自注意力机制 (Self-Attention) 数学公式推导与缩放因子 1/sqrt(d_k) 的作用", category: "Transformer 架构", status: "Todo" },
  { id: "th-mha", title: "多头注意力 (MHA)、多查询注意力 (MQA) 与分组查询注意力 (GQA) 异同", category: "Transformer 架构", status: "Todo" },
  { id: "th-rope", title: "旋转位置编码 (RoPE) 的数学原理与外推特性", category: "Transformer 架构", status: "Todo" },
  { id: "th-normalization", title: "LayerNorm 归一化位置 (Pre-LN vs Post-LN) 以及 RMSNorm 原理", category: "Transformer 架构", status: "Todo" },

  // 大语言模型预训练与分词
  { id: "th-tokenizer", title: "BPE (Byte Pair Encoding)、WordPiece 和 SentencePiece 分词算法", category: "LLM 预训练", status: "Todo" },
  { id: "th-scaling-laws", title: "大模型 Scaling Laws (Chinchilla 定律) 算力、参数量与数据量平衡关系", category: "LLM 预训练", status: "Todo" },

  // 微调与对齐技术 (SFT & Alignment)
  { id: "th-sft", title: "监督微调 (SFT) 数据格式设计与 Mask 机制实现", category: "LLM 微调与对齐", status: "Todo" },
  { id: "th-lora", title: "LoRA (Low-Rank Adaptation) 与 QLoRA 数学原理及低秩矩阵分解", category: "LLM 微调与对齐", status: "Todo" },
  { id: "th-rlhf", title: "RLHF (人类反馈强化学习) 三阶段流程、PPO 算法、Reward Model 设计", category: "LLM 微调与对齐", status: "Todo" },
  { id: "th-dpo", title: "DPO (Direct Preference Optimization) 直接偏好优化数学推导与损失函数", category: "LLM 微调与对齐", status: "Todo" },

  // 推理加速与工程优化
  { id: "th-kv-cache", title: "KV Cache 的数学机制、显存占用计算公式与 PagedAttention 解决显存碎片化", category: "LLM 推理优化", status: "Todo" },
  { id: "th-flash-attn", title: "FlashAttention 核心思想：SRAM 与 HBM 数据搬运优化、在线 Softmax", category: "LLM 推理优化", status: "Todo" },
  { id: "th-quantization", title: "模型量化技术：GPTQ, AWQ, SmoothQuant 机制 (FP16/INT8/INT4)", category: "LLM 推理优化", status: "Todo" },

  // 检索增强生成 (RAG) 与向量数据库
  { id: "th-rag", title: "RAG 流程设计：Dense Passage Retrieval、向量相似度计算 (Cosine, Inner Product)", category: "RAG 与向量数据库", status: "Todo" },
  { id: "th-vectordb", title: "向量检索算法：HNSW (分层导航可小世界) 与 IVF-PQ 原理", category: "RAG 与向量数据库", status: "Todo" }
];

export const TOTAL_ALL_TOPICS =
  PRESET_THEORY_TASKS.length +
  TOTAL_GRANDMASTER_TOPICS +
  ALL_EXTERNAL_TOPICS.length;
