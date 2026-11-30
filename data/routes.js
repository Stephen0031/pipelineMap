window.ROUTES = {
  qc: [
    {
      id: "short",
      name: "短读长",
      steps: ["先出报告", "短读长修剪", "写下阈值"],
      tools: ["fastp", "MultiQC", "Trimmomatic", "Cutadapt"],
      flows: ["nf-core/fetchngs"],
      methods: "Illumina 短读长先用 FastQC 检查每碱质量、接头和序列重复，再用 fastp 去除接头、截去末端低质量碱基并丢弃过短读长，双端读长保持配对。接头不在 fastp 默认识别范围内时改用 Cutadapt 或 Trimmomatic。多样本报告用 MultiQC 汇总。方法中写明程序版本、最短读长和质量阈值，以及过滤前后的读长数。"
    },
    {
      id: "long",
      name: "长读长",
      steps: ["先出报告", "长读长过滤", "写下阈值"],
      tools: ["MultiQC"],
      flows: ["nf-core/nanoseq"],
      methods: "ONT 或 PacBio 读长用 NanoPlot 查看长度分布和平均质量，再用 Chopper 或 Filtlong 按长度和平均质量过滤。不把 Illumina 的 Q30 比例直接套到长读长上。方法中保留过滤前后的读长数、N50 和总碱基数，并用 MultiQC 汇总批次报告。"
    }
  ],
  assembly: [
    {
      id: "hifi",
      name: "PacBio HiFi",
      steps: ["按读长选组装器", "挂到染色体", "分开评估"],
      tools: ["hifiasm", "YaHS", "RagTag", "Merqury"],
      flows: ["nf-core/genomeassembler", "verkko", "HapHiC", "nf-core/genomeqc"],
      methods: "PacBio HiFi 读长用 hifiasm 组装；有 Hi-C 或亲本数据时直接输出分相后的单体型。Contig 用 YaHS 结合 Hi-C 挂到染色体，有近缘参考时用 RagTag 辅助。挂载后检查 Hi-C 接触图并改正明显错挂。BUSCO 报告基因完整度并写明谱系库，QUAST 报告 contig 指标，Merqury 报告 QV 和 k-mer 完整性，三项分开写。"
    },
    {
      id: "ont",
      name: "ONT",
      steps: ["按读长选组装器", "抛光", "挂到染色体", "分开评估"],
      tools: ["Flye", "NextDenovo", "YaHS", "RagTag", "Merqury"],
      flows: ["nf-core/genomeassembler", "verkko", "HapHiC", "nf-core/genomeqc"],
      methods: "ONT 读长用 Flye 或 NextDenovo 组装，再用 NextPolish 或 Medaka 抛光。若同时有 Illumina 短读长，再做一轮 Pilon 或 Polypolish，QV 不再上升即停止。染色体挂载用 YaHS 或 HapHiC，有近缘参考时用 RagTag。评估仍分开报告 BUSCO、QUAST 和 Merqury。"
    },
    {
      id: "short",
      name: "仅短读长",
      steps: ["按读长选组装器", "分开评估"],
      tools: ["RagTag", "Merqury"],
      flows: ["nf-core/genomeqc"],
      methods: "只有 Illumina 短读长时，组装目标定为 contig，并写明未达到染色体水平。有近缘参考时用 RagTag 做参考引导挂载。评估报告 BUSCO 和能够计算的 k-mer 完整性，不把 contig N50 写成染色体组装。"
    }
  ],
  annotation: [
    {
      id: "euk",
      name: "真核",
      steps: ["真核：先处理重复序列", "真核：基因结构", "功能注释"],
      tools: ["BRAKER3", "EDTA", "eggNOG-mapper"],
      flows: ["nf-core/genomeannotation", "nf-core/proteinfamilies"],
      methods: "真核基因组先屏蔽重复序列，植物用 EDTA。基因结构用 BRAKER3，并提供 RNA-seq 或蛋白证据。功能、GO 和通路用 eggNOG-mapper。方法中写明重复序列库、证据数据和各程序版本。"
    },
    {
      id: "prok",
      name: "细菌和古菌",
      steps: ["细菌和古菌", "功能注释"],
      tools: ["Bakta", "Prokka", "eggNOG-mapper"],
      flows: ["nf-core/proteinfamilies"],
      methods: "细菌和古菌基因组用 Bakta 注释基因、tRNA 和功能。需要与较早文献的基因编号对齐时，用 Prokka 复跑并注明版本差异。eggNOG-mapper 用来补充 GO 和通路。方法中写明数据库版本。"
    }
  ],
  evolution: [
    {
      id: "tree",
      name: "物种树",
      steps: ["同源基因", "比对和物种树", "家族和选择压力"],
      tools: ["OrthoFinder", "IQ-TREE 2", "ASTRAL-III", "CAFE 5"],
      flows: ["nf-core/genephylo", "nf-core/multiplesequencealign"],
      methods: "蛋白序列用 OrthoFinder 划分直系同源并得到基因树。单拷贝基因用 MAFFT 比对、trimAl 修剪后，用 IQ-TREE 2 构建物种树。基因树冲突明显时用 ASTRAL-III 汇总。基因家族扩张与收缩用 CAFE 5，输入为超度量物种树。方法中写明注释版本、比对修剪参数和模型选择。"
    },
    {
      id: "synteny",
      name: "共线性",
      steps: ["共线性", "家族和选择压力"],
      tools: ["MCScanX", "WGDI", "CAFE 5"],
      flows: ["nf-core/pairgenomealign"],
      methods: "基因共线性用 MCScanX 或 WGDI 检测，全基因组加倍和 Ks 用 WGDI。有物种树时，家族扩张与收缩用 CAFE 5。共线性块和 Ks 峰分开解释，不把共线性块数量直接写成加倍次数。"
    }
  ],
  bacteria: [
    {
      id: "hybrid",
      name: "杂交组装",
      steps: ["杂交组装", "环和起始位点", "注释和质量"],
      tools: ["Unicycler", "Polypolish", "Bakta", "CheckM2", "MOB-suite"],
      flows: ["nf-core/bacass", "dnaapler"],
      methods: "Illumina 短读长加上 ONT 或 PacBio 长读长时，用 Unicycler 做杂交组装，再用 Polypolish 以短读长抛光。确认复制子闭合后，用 dnaapler 把染色体起点转到 dnaA。注释用 Bakta，完整度和污染用 CheckM2，质粒用 MOB-suite 分型。方法中写明长读长类型和哪些复制子已闭合。"
    },
    {
      id: "long",
      name: "纯长读长",
      steps: ["纯长读长", "环和起始位点", "注释和质量"],
      tools: ["Trycycler", "Bakta", "CheckM2", "MOB-suite"],
      flows: ["nf-core/bacass", "dnaapler"],
      methods: "只有长读长时用 Flye 组装，再用 Medaka 抛光。需要核对环是否真实闭合时，用 Trycycler 对多次独立组装取共识。染色体起点用 dnaapler 转到 dnaA。注释用 Bakta，完整度和污染用 CheckM2，质粒用 MOB-suite。若之后补做短读长抛光，单独记录，不与纯长读长共识混成同一次抛光。"
    }
  ],
  pangenome: [
    {
      id: "graph",
      name: "图泛基因组",
      steps: ["先统一注释", "图泛基因组", "和表型或系统发育一起看"],
      tools: ["Minigraph-Cactus"],
      flows: ["nf-core/pangenome", "pggb"],
      methods: "基因组序列用 Minigraph-Cactus 或 PGGB 建成泛基因组图，用来查看线性参考里看不到的结构变异。输入基因组先完成同一套注释和基本过滤。方法中写明基因组数量、是否包含参考，以及图构建软件的版本。"
    },
    {
      id: "genes",
      name: "细菌基因集",
      steps: ["先统一注释", "细菌基因集", "和表型或系统发育一起看"],
      tools: ["Panaroo", "Roary"],
      flows: [],
      methods: "各菌株先用同一版本的 Bakta 或 Prokka 注释，再用 Panaroo 构建基因存在缺失矩阵。Roary 只在需要和旧文献的基因簇编号对照时使用。矩阵与系统发育或表型一起解释，核心基因和云基因的菌株占比阈值写入方法。"
    }
  ],
  fungi: [
    {
      id: "genes",
      name: "基因注释",
      steps: ["组装", "重复序列和基因", "比较"],
      tools: ["Funannotate", "BRAKER3", "BUSCO"],
      flows: ["funannotate", "nf-core/genomeannotation"],
      methods: "真菌组装按读长类型选择与动植物组装相同的工具。重复序列屏蔽后，用 Funannotate 或 BRAKER3 预测基因；有 RNA-seq 或蛋白证据时打开对应证据。完整度用真菌 BUSCO 谱系，并写明 fungi_odb 版本。多个菌株的核心基因用 OrthoFinder 比较。"
    },
    {
      id: "bgc",
      name: "次级代谢",
      steps: ["次级代谢"],
      tools: [],
      flows: ["nf-core/funcscan"],
      methods: "次级代谢基因簇在组装序列上用 antiSMASH 或 nf-core/funcscan 注释。完整度和边界清楚的簇与片段簇分开计数。方法中写明 antiSMASH 版本，以及是否使用了比较簇数据库。"
    }
  ],
  metagenome: [
    {
      id: "mag",
      name: "组装和分箱",
      steps: ["质控和去宿主", "组装", "分箱和合并", "质量、去冗余和分类"],
      tools: ["MEGAHIT", "metaSPAdes", "MetaBAT 2", "SemiBin2", "DAS Tool", "GTDB-Tk", "MetaWRAP"],
      flows: ["nf-core/mag", "anvi'o", "nf-core/detaxizer", "nf-core/funcscan"],
      methods: "读长用 fastp 质控，并用宿主基因组去掉宿主读段。组装用 MEGAHIT 或 metaSPAdes。分箱使用 MetaBAT 2 或 SemiBin2，多个结果用 DAS Tool 合并。宏基因组组装基因组的完整度和污染用 CheckM2，分类用 GTDB-Tk。这套结果与读段分类的丰度分开报告。"
    },
    {
      id: "reads",
      name: "读段分类",
      steps: ["质控和去宿主", "群落组成和功能"],
      tools: ["MetaPhlAn 4", "Kraken 2"],
      flows: ["nf-core/taxprofiler", "nf-core/detaxizer"],
      methods: "读长质控和去宿主之后，用 MetaPhlAn 4 按标记基因或用 Kraken 2 按 k-mer 估计群落组成。结果是读段分类，不写成宏基因组组装基因组的物种组成。方法中写明数据库版本和置信阈值。"
    }
  ],
  metatranscriptome: [
    {
      id: "catalog",
      name: "有基因目录",
      steps: ["去掉 rRNA", "定量", "功能和差异"],
      tools: ["SortMeRNA", "HUMAnN 3", "featureCounts"],
      flows: [],
      methods: "宏转录组先用 SortMeRNA 去除 rRNA。已有同批宏基因组基因目录时，把读长比对到该目录并用 featureCounts 计数，通路用 HUMAnN 3。rRNA 读段不计入功能丰度。差异比较使用原始计数，并写明基因目录的来源。"
    },
    {
      id: "denovo",
      name: "从头组装",
      steps: ["去掉 rRNA", "功能和差异"],
      tools: ["SortMeRNA", "rnaSPAdes", "Trinity", "HUMAnN 3"],
      flows: ["nf-core/metatdenovo"],
      methods: "没有基因目录时，先用 SortMeRNA 去除 rRNA，再用 rnaSPAdes 或 Trinity 做从头组装，然后定量和功能注释。nf-core/metatdenovo 可以把组装、定量和注释接在一起。组装转录本的计数不与基因目录定量拼进同一张差异表。"
    }
  ],
  amplicon: [
    {
      id: "ssu",
      name: "16S",
      steps: ["导入和引物", "去噪", "分类", "下游"],
      tools: ["QIIME 2", "DADA2", "phyloseq", "vsearch"],
      flows: ["nf-core/ampliseq", "QIIME 2"],
      methods: "16S 扩增子用 QIIME 2 导入双端读长，去除引物后用 DADA2 按错误模型去噪，得到 ASV。分类数据库用 SILVA，并写明版本和引物区段。组成和多样性用 phyloseq 或 QIIME 2 的多样性分析，低丰度 ASV 的过滤规则事先固定。"
    },
    {
      id: "its",
      name: "ITS",
      steps: ["导入和引物", "去噪", "分类", "下游"],
      tools: ["QIIME 2", "DADA2", "phyloseq", "vsearch"],
      flows: ["nf-core/ampliseq", "QIIME 2"],
      methods: "ITS 扩增子用 QIIME 2 导入，去除引物后用 DADA2 生成 ASV。分类用 UNITE，不用 SILVA。ITS 长度差异大，合并双端之前核对引物和截断长度。多样性分析与 16S 相同，但不把 ITS 的 ASV 数直接和 16S 比较。"
    }
  ],
  virome: [
    {
      id: "all",
      name: "病毒组",
      methods: "病毒组读长质控并去除宿主后组装。病毒序列用 geNomad 或 VirSorter2 识别，完整度和宿主基因污染用 CheckV 评估，再按 CheckV 质量等级过滤。VIBRANT 可同时给出代谢注释。方法中写明识别工具的数据库版本和保留的最低完整度，不把单条病毒 contig 直接称为完整病毒基因组。"
    }
  ],
  rnaseq: [
    {
      id: "ref",
      name: "有参考",
      steps: ["优先用现成流程", "有参考的定量", "差异表达"],
      tools: ["nf-core", "STAR", "Salmon", "DESeq2", "edgeR"],
      flows: ["nf-core/rnaseq", "rna-seq-star-deseq2"],
      methods: "有参考基因组时使用 nf-core/rnaseq，方法中写明流程 release、参考基因组和注释版本。基因计数用 STAR 比对后 featureCounts；转录本定量用 Salmon 或 kallisto，经 tximport 汇总到基因后再做差异分析。差异表达用 DESeq2 或 edgeR 之一，输入为原始计数。设计公式只放入有记录的批次和预先指定的比较。"
    },
    {
      id: "denovo",
      name: "无参考",
      steps: ["无参考", "差异表达"],
      tools: ["DESeq2", "edgeR"],
      flows: ["nf-core/denovotranscript"],
      methods: "没有可用参考基因组时，用 Trinity 或 nf-core/denovotranscript 组装转录本，质控在组装之前完成。冗余转录本先聚类再注释。差异分析仍用 DESeq2 或 edgeR，并写明计数是转录本水平还是聚类后的水平。"
    },
    {
      id: "small",
      name: "小 RNA",
      steps: ["优先用现成流程"],
      tools: ["nf-core"],
      flows: ["nf-core/smrnaseq"],
      methods: "小 RNA 使用 nf-core/smrnaseq 做质控、比对和定量。接头和长度范围按文库试剂写明，成熟体参考的来源和版本一并记录。不把小 RNA 计数送进为长 RNA 设计的 nf-core/rnaseq。"
    },
    {
      id: "iso",
      name: "Iso-Seq",
      steps: ["优先用现成流程"],
      tools: ["nf-core"],
      flows: ["nf-core/isoseq"],
      methods: "PacBio Iso-Seq 使用 nf-core/isoseq 处理全长转录本。方法中写明引物、是否聚类，以及转录本如何与参考注释比较。Iso-Seq 转录本不与短读长 Salmon 定量混成一套表达矩阵，除非分别说明定量来源。"
    },
    {
      id: "ribo",
      name: "Ribo-seq",
      steps: ["优先用现成流程"],
      tools: ["nf-core"],
      flows: ["nf-core/riboseq"],
      methods: "核糖体图谱使用 nf-core/riboseq 做质控、比对和读段位置分析。方法中写明片段长度范围、P 位点偏移，以及用作对照的 RNA-seq。核糖体占用和 RNA 丰度分开列表。"
    }
  ],
  singlecell: [
    {
      id: "scrna",
      name: "单细胞",
      steps: ["定量", "过滤和整合", "聚类和标记"],
      tools: ["Scanpy", "Seurat"],
      flows: ["nf-core/scrnaseq", "nf-core/scdownstream"],
      methods: "10x 单细胞 RNA 用 Cell Ranger 或 STARsolo 定量，或直接运行 nf-core/scrnaseq。细胞过滤同时看基因数、UMI 数和线粒体比例，阈值按该批次的分布设定。整合、聚类和标记基因用 Scanpy 或 Seurat。方法中写明参考基因组、期望细胞数和整合时校正的批次。"
    },
    {
      id: "spatial",
      name: "空间",
      steps: ["空间"],
      tools: ["Squidpy"],
      flows: [],
      methods: "空间转录组在得到斑点或细胞的表达矩阵后，用 Squidpy 做邻域、共现和空间自相关。组织域按坐标划分，不只按表达聚类。方法中写明平台和分辨率。空间邻域的定义与表达聚类的分辨率分开报告。"
    }
  ],
  epigenome: [
    {
      id: "peak",
      name: "ATAC 与 ChIP",
      steps: ["ATAC 和 ChIP", "信号图"],
      tools: ["MACS", "deepTools"],
      flows: ["nf-core/atacseq", "nf-core/chipseq", "nf-core/cutandrun"],
      methods: "ATAC-seq 用 nf-core/atacseq，ChIP-seq 用 nf-core/chipseq，CUT&RUN 用 nf-core/cutandrun。峰用 MACS 检测，覆盖度矩阵和指纹图用 deepTools。方法中写明参考基因组、峰检测阈值，以及 ChIP 的 input 或 CUT&RUN 的对照。"
    },
    {
      id: "methyl",
      name: "甲基化",
      steps: ["亚硫酸盐甲基化", "信号图"],
      tools: ["Bismark", "deepTools"],
      flows: ["nf-core/methylseq"],
      methods: "亚硫酸盐测序用 nf-core/methylseq 或 Bismark 比对并调用甲基化。方法中写明参考基因组和 CpG 覆盖度下限。样品间比较使用覆盖度过滤后的甲基化比例。"
    },
    {
      id: "hic",
      name: "Hi-C",
      steps: ["Hi-C", "信号图"],
      tools: ["HiC-Pro", "deepTools"],
      flows: ["nf-core/hic"],
      methods: "Hi-C 用 nf-core/hic 或 HiC-Pro 做比对、有效接触对过滤和矩阵。方法中写明内切酶或无酶方案、分辨率和归一化方法。接触矩阵、区室和 TAD 分开报告。用于染色体挂载的 Hi-C 与这里的构象分析分开记录参数。"
    }
  ],
  variant: [
    {
      id: "call",
      name: "变异检测",
      steps: ["比对和重复", "叫变异", "位点质控"],
      tools: ["GATK", "DeepVariant", "BWA"],
      flows: ["nf-core/sarek", "dna-seq-gatk-variant-calling", "nf-core/rnavar"],
      methods: "短读长用 BWA-MEM2 比对到参考基因组，并按文库类型标记重复。胚系变异用 GATK 做 GVCF 联合调用，或用 DeepVariant 做单样本调用后再联合基因分型。方法中写明参考基因组版本、已知位点库和过滤条件。RNA-seq 变异另用 nf-core/rnavar，不与 DNA 的等位基因比例直接比较。"
    },
    {
      id: "gwas",
      name: "群体与关联",
      steps: ["位点质控", "关联和遗传力"],
      tools: ["PLINK", "GCTA"],
      flows: ["nf-core/gwas"],
      methods: "关联分析前用 PLINK 做样本和位点质控，包括缺失率、次等位基因频率、Hardy-Weinberg 平衡，以及亲缘或主成分。关联用 GEMMA 或 GCTA，遗传力用 GCTA。协变量包含反映群体结构的主成分。方法中写明质控阈值和表型处理方式。"
    }
  ],
  proteome: [
    {
      id: "dda",
      name: "DDA",
      steps: ["DDA 搜库", "定量表"],
      tools: ["MaxQuant", "MSFragger"],
      flows: ["nf-core/quantms"],
      methods: "DDA 数据用 MaxQuant 或 MSFragger（FragPipe）搜索。序列库为目标物种蛋白组加上常见污染蛋白，母离子和碎片容差按仪器填写。方法中写明酶切、修饰，以及肽段和蛋白的错误发现率阈值。分组比较使用过滤后的强度，缺失值按随机缺失或低于检测限分别处理，并保留生物学重复。"
    },
    {
      id: "dia",
      name: "DIA",
      steps: ["DIA", "定量表"],
      tools: ["DIA-NN"],
      flows: ["nf-core/diaproteomics"],
      methods: "DIA 数据用 DIA-NN 鉴定和定量。同一批比较只使用一种谱图库，实验库和预测库不混用。序列库包含目标蛋白和污染蛋白。与 DDA 结果对照时分开归一化，不把两种采集模式的强度拼进同一张检验表。"
    }
  ],
  metabolome: [
    {
      id: "all",
      name: "代谢组",
      methods: "非靶向液相色谱质谱用 XCMS 或 MS-DIAL 做峰检测、对齐和填充，峰宽等参数在全部样品上保持不变。谱图网络用 GNPS，分子式和结构候选用 SIRIUS，统计用 MetaboAnalyst。方法中写明正负离子模式、空白扣除规则和注释证据等级。未鉴定特征保留质荷比和保留时间，不写成确定的代谢物。"
    }
  ],
  multiomics: [
    {
      id: "unsup",
      name: "无监督",
      steps: ["对齐样品", "无监督因子"],
      tools: ["MOFA2"],
      flows: ["MOFA2"],
      methods: "同一样品的各组学矩阵先按样品编号对齐，只保留各层都测到的样品。用 MOFA2 做无监督因子分解，每层在进入模型前完成自己的归一化。方法中写明因子个数和每层权重。因子用载荷解释，不直接写成某条通路。"
    },
    {
      id: "sup",
      name: "有分组",
      steps: ["对齐样品", "有分组的整合"],
      tools: ["mixOmics"],
      flows: ["nf-core/differentialabundance"],
      methods: "样品有事先定义的分组时，用 mixOmics 的 DIABLO 做有监督整合。特征选择的分组和交叉验证折次写入方法，检验分组不参与调参。单层计数的差异分析可先用 nf-core/differentialabundance 完成，再把选定特征送进整合。"
    },
    {
      id: "net",
      name: "相关网络",
      steps: ["对齐样品", "相关网络"],
      tools: ["WGCNA"],
      flows: [],
      methods: "在单层矩阵或对齐后的特征上，用 WGCNA 构建加权共变化网络。软阈值按无标度拟合选择并在方法中报告。模块与表型的相关单独检验。枢纽基因在独立数据或另一组学中复核后再写入结论。"
    }
  ]
};
