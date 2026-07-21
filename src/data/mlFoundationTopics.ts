import { TheoryTask } from "../types";

type MLTaskInput = {
  id: string;
  module: string;
  title: string;
  priority: "P0" | "P1" | "P2";
  difficulty?: "Easy" | "Medium" | "Hard";
  subtopics: string[];
  derivations?: string[];
  comparisons?: string[];
  codeDrills?: string[];
  hooks: [string, string, string];
  officialRefs?: string[];
};

const outlineBinding = {
  sourceId: "uploaded_ml_interview_outline",
  sourceRole: "review_outline" as const,
  sourceUrl: "",
  trustLevel: 1 as const,
  lastCheckedAt: "2026-07-11",
};

const makeTask = (input: MLTaskInput): TheoryTask => ({
  id: input.id,
  type: "theory",
  track: "ml_foundations",
  module: input.module,
  title: input.title,
  category: "机器学习基础",
  status: "Todo",
  priority: input.priority,
  difficulty: input.difficulty || (input.priority === "P2" ? "Hard" : "Medium"),
  interviewWeight: input.priority === "P0" ? 4 : input.priority === "P1" ? 3 : 2,
  subtopics: input.subtopics,
  derivationTargets: input.derivations || [],
  comparisonTargets: input.comparisons || [],
  codeDrills: input.codeDrills || [],
  tags: [input.module, ...input.title.match(/[A-Za-z][A-Za-z0-9-]*/g) || []],
  interviewHooks: [
    { level: 1, question: input.hooks[0], focus: "concept" },
    { level: 2, question: input.hooks[1], focus: input.derivations?.length ? "derivation" : "comparison" },
    { level: 3, question: input.hooks[2], focus: "engineering" },
  ],
  passCriteria: {
    mustExplain: input.subtopics.slice(0, 4),
    mustDerive: input.derivations || [],
    mustCompare: input.comparisons || [],
    mustImplement: input.codeDrills || [],
    mustDiscussTradeoff: [input.hooks[2]],
  },
  sourceRefs: ["uploaded-ml-outline", ...(input.officialRefs || [])],
  sourceBindings: [{ ...outlineBinding, sourceTopicId: input.module }],
  verificationStatus: input.officialRefs?.length ? "partially_verified" : "needs_review",
});

export const ML_FOUNDATION_TASKS: TheoryTask[] = [
  makeTask({ id: "ml-foundations-paradigms", module: "ml_paradigms", title: "机器学习任务范式：回归、分类、聚类与概率模型", priority: "P0", subtopics: ["有监督与无监督学习", "回归、分类与聚类", "概率模型", "生成式与判别式模型", "分类器及典型应用"], comparisons: ["回归 vs 分类 vs 聚类", "生成式模型 vs 判别式模型"], hooks: ["如何判断一个业务问题属于回归、分类还是聚类？", "生成式模型和判别式模型分别学习什么分布？", "面对标签稀缺的新业务，你会如何选择学习范式？"] }),
  makeTask({ id: "ml-foundations-linear-regression", module: "linear_regression", title: "线性回归：最小二乘、模型假设与工程边界", priority: "P0", subtopics: ["线性回归原理", "残差平方和", "最小二乘参数求解", "线性模型假设", "异常值与共线性", "线性回归工程边界"], derivations: ["最小二乘目标函数", "正规方程", "梯度下降更新式"], comparisons: ["线性回归 vs 逻辑回归"], codeDrills: ["使用 NumPy 实现最小二乘与梯度下降"], hooks: ["线性回归在拟合什么？", "从残差平方和推导正规方程。", "存在强共线性和异常值时如何诊断并改进？"], officialRefs: ["sklearn-linear-models"] }),
  makeTask({ id: "ml-foundations-logistic-regression", module: "logistic_regression", title: "逻辑回归：概率建模、交叉熵与决策边界", priority: "P0", subtopics: ["Sigmoid 与对数几率", "二分类概率", "交叉熵", "决策边界", "参数解释", "类别不平衡"], derivations: ["Sigmoid 与 log-odds", "二元交叉熵", "损失函数梯度"], comparisons: ["逻辑回归 vs 线性回归", "逻辑回归 vs SVM"], codeDrills: ["从零实现 Logistic Regression 单步梯度更新"], hooks: ["为什么逻辑回归是分类器？", "从伯努利似然推导交叉熵。", "面对类别不平衡时如何设置阈值、权重和评估指标？"], officialRefs: ["sklearn-linear-models"] }),
  makeTask({ id: "ml-foundations-regularization-l0-l1-l2", module: "regularization", title: "正则化：L0、L1、L2、Lasso 与 Ridge", priority: "P0", difficulty: "Hard", subtopics: ["正则化的作用", "L0、L1、L2 定义", "Lasso 与 Ridge", "L1 零点不可导", "次梯度与坐标下降", "L1 稀疏性", "正则化与过拟合"], derivations: ["带 L1 正则项的目标函数", "带 L2 正则项的目标函数", "L2 梯度", "L1 次梯度"], comparisons: ["L1 vs L2", "Lasso vs Ridge", "特征选择 vs 参数收缩"], codeDrills: ["使用 sklearn 对比 Lasso 与 Ridge 的系数路径"], hooks: ["正则化为什么能够减少过拟合？", "为什么 L1 比 L2 更容易产生稀疏解？", "大量相关特征下应如何选择 Lasso、Ridge 或 ElasticNet？"], officialRefs: ["sklearn-linear-models"] }),
  makeTask({ id: "ml-foundations-generalization", module: "generalization", title: "模型泛化：过拟合、欠拟合与偏差—方差权衡", priority: "P0", subtopics: ["过拟合定义与原因", "减少过拟合", "欠拟合定义与原因", "减少欠拟合", "模型容量", "偏差—方差权衡"], derivations: ["期望泛化误差的偏差—方差分解"], comparisons: ["高偏差 vs 高方差"], hooks: ["如何区分过拟合和欠拟合？", "解释偏差—方差分解中各项含义。", "训练误差和验证误差曲线出现不同形态时如何处理？"] }),
  makeTask({ id: "ml-foundations-validation", module: "validation", title: "模型验证：交叉验证、数据泄漏与超参数搜索", priority: "P0", subtopics: ["训练集、验证集与测试集", "K 折交叉验证", "K 的选择", "GridSearchCV", "RandomizedSearchCV", "数据泄漏"], comparisons: ["GridSearchCV vs RandomizedSearchCV", "普通 K 折 vs 分层 K 折"], codeDrills: ["构造 sklearn Pipeline 避免预处理泄漏"], hooks: ["交叉验证解决什么问题？", "为什么预处理必须放进交叉验证 Pipeline？", "时间序列和用户分组数据应如何划分？"], officialRefs: ["sklearn-model-selection"] }),
  makeTask({ id: "ml-foundations-classification-metrics", module: "classification_metrics", title: "分类评估：混淆矩阵、Precision、Recall、F1 与 AUC", priority: "P0", subtopics: ["混淆矩阵", "Accuracy、Precision、Recall", "F1", "ROC-AUC", "PR-AUC", "类别不平衡", "多分类与多标签"], derivations: ["由混淆矩阵计算 Precision、Recall 与 F1"], comparisons: ["ROC-AUC vs PR-AUC", "Micro vs Macro vs Weighted averaging"], codeDrills: ["用具体混淆矩阵计算并验证全部指标"], hooks: ["Precision 和 Recall 分别关注什么？", "给定混淆矩阵计算 F1。", "极度类别不平衡时为什么 PR-AUC 往往比 Accuracy 更有信息？"], officialRefs: ["sklearn-model-evaluation"] }),
  makeTask({ id: "ml-foundations-feature-engineering", module: "feature_engineering", title: "特征工程：缩放、选择、提取、类别编码与数据问题", priority: "P0", subtopics: ["标准化与归一化", "哪些模型需要缩放", "特征选择与特征提取", "类别特征编码", "组合特征", "噪声与缺失值", "类别不平衡"], comparisons: ["标准化 vs 归一化", "特征选择 vs 特征提取"], codeDrills: ["使用 ColumnTransformer 构建数值与类别特征 Pipeline"], hooks: ["为什么树模型通常不依赖特征缩放？", "特征选择和 PCA 有何本质区别？", "高基数类别、缺失值与类别不平衡同时出现时如何设计 Pipeline？"], officialRefs: ["sklearn-model-selection"] }),
  makeTask({ id: "ml-foundations-fm-ffm", module: "fm_ffm", title: "FM 与 FFM：高维稀疏特征交互建模", priority: "P2", difficulty: "Hard", subtopics: ["高维稀疏组合特征", "二阶特征交互", "FM 参数共享", "FFM field", "参数量与计算量", "CTR 与 DeepFM"], derivations: ["FM 二阶交互的线性复杂度化简"], comparisons: ["FM vs FFM", "FM vs DeepFM"], hooks: ["线性模型为什么难以学习稀疏组合特征？", "推导 FM 二阶项如何从平方复杂度降为线性复杂度。", "CTR 场景中何时值得使用 FFM 而不是 FM？"] }),
  makeTask({ id: "ml-foundations-decision-tree", module: "decision_tree", title: "决策树：熵、信息增益、基尼系数与树算法比较", priority: "P1", subtopics: ["决策树递归划分", "熵与信息增益", "信息增益率", "基尼系数", "ID3、C4.5、CART", "剪枝与缺失值", "决策树优缺点"], derivations: ["信息熵与信息增益", "二分类基尼系数"], comparisons: ["ID3 vs C4.5 vs CART", "预剪枝 vs 后剪枝"], codeDrills: ["手算一个节点的最佳划分"], hooks: ["决策树如何选择划分特征？", "给定样本分布计算信息增益和基尼下降。", "高基数类别和缺失值会给树模型带来什么问题？"], officialRefs: ["sklearn-decision-trees"] }),
  makeTask({ id: "ml-foundations-knn", module: "knn", title: "KNN：距离度量、K 值选择与高维近邻搜索", priority: "P1", subtopics: ["KNN 原理", "K 值选择", "欧氏与曼哈顿距离", "高维距离失效", "KD-Tree 与 Ball-Tree", "类别不平衡"], derivations: ["欧氏距离与曼哈顿距离"], comparisons: ["KD-Tree vs Ball-Tree vs brute force"], codeDrills: ["从零实现带投票权重的 KNN"], hooks: ["KNN 为什么被称为惰性学习？", "K 过大或过小分别会怎样？", "高维且类别不平衡时如何改造 KNN？"], officialRefs: ["sklearn-nearest-neighbors"] }),
  makeTask({ id: "ml-foundations-svm", module: "svm", title: "SVM：最大间隔、对偶问题、核技巧与参数调优", priority: "P1", difficulty: "Hard", subtopics: ["分类边界与最大间隔", "支持向量", "硬间隔与软间隔", "原始与对偶问题", "KKT 条件", "核技巧", "C 与 gamma", "多分类与概率输出"], derivations: ["硬间隔原始优化问题", "拉格朗日函数", "KKT 条件", "SVM 对偶问题"], comparisons: ["SVM vs Logistic Regression", "LinearSVC vs SVC", "线性核 vs RBF 核"], codeDrills: ["在二维数据上比较不同 C 与 gamma 的决策边界"], hooks: ["为什么最大间隔可能泛化更好？", "从原始问题到对偶问题需要哪些步骤？", "大样本高维数据中如何选择 LinearSVC、SVC 或 Logistic Regression？"], officialRefs: ["sklearn-svm"] }),
  makeTask({ id: "ml-foundations-ensemble", module: "ensemble_learning", title: "集成学习：Bagging、Boosting、随机森林、GBDT 与 XGBoost", priority: "P1", subtopics: ["Bagging", "Boosting", "Hard 与 Soft Voting", "随机森林", "AdaBoost", "GBDT 与 XGBoost", "LightGBM", "偏差与方差"], derivations: ["AdaBoost 样本权重更新", "GBDT 负梯度拟合"], comparisons: ["Bagging vs Boosting", "随机森林 vs GBDT", "XGBoost vs LightGBM"], codeDrills: ["使用 sklearn 比较 Voting、RandomForest 与 GradientBoosting"], hooks: ["Bagging 和 Boosting 分别主要降低什么误差？", "为什么 GBDT 每轮拟合负梯度？", "千万级稀疏数据下如何在随机森林、XGBoost 和 LightGBM 中选型？"], officialRefs: ["sklearn-ensemble"] }),
  makeTask({ id: "ml-foundations-unsupervised", module: "unsupervised_learning", title: "无监督学习：聚类、K-Means 与降维", priority: "P1", subtopics: ["聚类与分类", "K-Means", "K-Means 初始化", "K 的选择", "K-Means 优化", "聚类评估", "PCA 与高维问题"], derivations: ["K-Means 质心更新", "PCA 最大方差目标"], comparisons: ["聚类 vs 分类", "PCA vs 特征选择"], codeDrills: ["从零实现 K-Means 单轮分配与质心更新"], hooks: ["K-Means 的优化目标是什么？", "推导质心为何等于簇内样本均值。", "非球形簇、高维数据和异常值并存时如何改进？"], officialRefs: ["sklearn-unsupervised"] }),
  makeTask({ id: "ml-foundations-probabilistic-models", module: "probabilistic_models", title: "概率模型：朴素贝叶斯与生成式、判别式模型", priority: "P1", subtopics: ["贝叶斯公式", "条件独立假设", "朴素贝叶斯", "生成式建模", "概率模型与判别模型"], derivations: ["朴素贝叶斯后验分类规则"], comparisons: ["朴素贝叶斯 vs 逻辑回归", "生成式 vs 判别式模型"], codeDrills: ["实现带拉普拉斯平滑的多项式朴素贝叶斯"], hooks: ["朴素贝叶斯的朴素体现在哪里？", "从贝叶斯公式推导分类决策规则。", "文本分类中什么时候朴素贝叶斯可能优于逻辑回归？"] }),
  makeTask({ id: "ml-foundations-system-design", module: "ml_system_design", title: "机器学习系统设计：从数据处理到训练、评估与上线", priority: "P0", difficulty: "Hard", subtopics: ["完整机器学习项目流程", "数据清洗", "特征工程", "训练与评估", "高偏差与高方差诊断", "千万级数据与内存约束", "上线与监控", "数据漂移与模型退化"], comparisons: ["离线指标 vs 在线指标", "批训练 vs 增量训练"], codeDrills: ["设计可复现的 sklearn Pipeline 与模型版本记录"], hooks: ["一个完整机器学习项目包含哪些阶段？", "如何用学习曲线定位高偏差和高方差？", "千万级样本、千维特征且内存有限时如何完成训练、上线和监控？"], officialRefs: ["sklearn-model-selection"] }),
];

export const ML_FOUNDATION_INTERVIEW_POINT_COUNT = ML_FOUNDATION_TASKS.reduce((sum, task) => sum + (task.subtopics?.length || 0), 0);
