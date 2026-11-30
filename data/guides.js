window.GUIDES = {
  reviewed: "2026-11-22",
  groups: [
    { gid: "start", name: "开始之前" },
    { gid: "genome", name: "基因组" },
    { gid: "micro", name: "微生物组" },
    { gid: "tx", name: "转录与调控" },
    { gid: "other", name: "变异与其他组学" }
  ],
  categories: [
    {
      id: "qc",
      group: "start",
      name: "测序质控",
      en: "Read QC",
      blurb: "短读长用 fastp，长读长看长度和平均质量，最后用 MultiQC 收成一份报告。",
      summary: "质控决定后面的组装、定量和变异能不能信。先看原始分布，再按文库类型修剪，修剪后核对留下了多少读长。",
      steps: [
        {
          title: "先出报告",
          body: "短读长用 FastQC 看每碱质量、接头和重复水平。ONT 或 PacBio 用 NanoPlot 看读长分布和平均质量。一批样本最后用 MultiQC 合成一页。",
          tools: ["FastQC", "NanoPlot", "MultiQC"]
        },
        {
          title: "短读长修剪",
          body: "Illumina 文库默认用 fastp：去接头、切尾部低质量、丢掉过短读长。双端数据保持成对。Trimmomatic 和 cutadapt 仍适合接头规则比较特殊的文库。",
          tools: ["fastp", "Trimmomatic", "cutadapt"]
        },
        {
          title: "长读长过滤",
          body: "长读长按长度和平均质量过滤，常用 Chopper 或 Filtlong。把短读长的 Q30 比例直接套到 ONT 上没有意义，保留读长的 N50 和总碱基数。",
          tools: ["Chopper", "Filtlong"]
        },
        {
          title: "写下阈值",
          body: "方法里写明工具版本、最短读长和质量阈值，以及过滤前后的读长数。不同批次阈值不一致时，后面的比较会把实验差异带进去。",
          tools: ["MultiQC"]
        }
      ],
      pipelines: [
        {
          name: "fastp",
          year: 2018,
          doi: "10.1093/bioinformatics/bty560",
          repo: "https://github.com/OpenGene/fastp",
          role: "短读长接头、质量和长度过滤的默认入口",
          note: "普通 Illumina 双端从 fastp 开始。它自带 HTML 报告，多样本再交给 MultiQC。"
        },
        {
          name: "MultiQC",
          year: 2016,
          doi: "10.1093/bioinformatics/btw354",
          repo: "https://github.com/MultiQC/MultiQC",
          role: "把 FastQC、fastp、比对和定量日志收成一份报告",
          note: "放在每条流程的最后，用来发现离群样本，而不是代替单样本的修剪。"
        },
        {
          name: "Trimmomatic",
          year: 2014,
          doi: "10.1093/bioinformatics/btu170",
          repo: "https://github.com/usadellab/Trimmomatic",
          role: "按滑动窗口和质量修剪 Illumina 读长",
          note: "接头序列已知、需要逐步控制窗口时仍然好用。新项目可以先用 fastp。"
        },
        {
          name: "Cutadapt",
          year: 2011,
          doi: "10.14806/ej.17.1.200",
          repo: "https://github.com/marcelm/cutadapt",
          role: "按接头序列做精确切除",
          note: "扩增子、小 RNA 和接头不在 fastp 自动规则里的文库，用它写清接头。"
        }
      ],
      queryCited: "(TITLE:\"fastp\" AND (TITLE:FASTQ OR TITLE:preprocessing OR TITLE:quality)) OR TITLE:\"Trimmomatic\" OR TITLE:\"MultiQC\" OR TITLE:\"Cutadapt\"",
      queryRecent: "((TITLE:\"fastp\" AND (TITLE:FASTQ OR TITLE:preprocessing)) OR TITLE:\"Trimmomatic\" OR TITLE:\"Cutadapt\" OR TITLE:\"MultiQC\") AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:\"quality control\" OR TITLE:\"read trimming\" OR TITLE:\"read preprocessing\") AND (TITLE:sequencing OR TITLE:Illumina OR TITLE:\"long-read\" OR TITLE:nanopore)"
    },
    {
      id: "assembly",
      group: "genome",
      name: "动植物基因组组装",
      en: "Genome assembly",
      blurb: "HiFi 用 hifiasm，ONT 用 Flye 或 NextDenovo，Hi-C 用 YaHS 挂到染色体，再用 BUSCO 和 Merqury 评估。",
      summary: "先按读长类型选组装器。HiFi 和 ONT 的抛光次数不同。挂到染色体之后要看 Hi-C 热图，再用独立指标评估完整性和准确度。",
      steps: [
        {
          title: "按读长选组装器",
          body: "PacBio HiFi 用 hifiasm，有 Hi-C 或亲本数据时直接分单体型。ONT 用 Flye 或 NextDenovo。只有 Illumina 短读长时，把目标定为 contig，并在文中写明达不到染色体级别。",
          tools: ["hifiasm", "Flye", "NextDenovo"]
        },
        {
          title: "抛光",
          body: "HiFi 组装通常不必反复抛光。ONT 组装用 NextPolish 或 Medaka，有短读长时再加一轮 Pilon 或 Polypolish。每轮之后看 QV，QV 不再上升就停止。",
          tools: ["NextPolish", "Medaka", "Pilon"]
        },
        {
          title: "挂到染色体",
          body: "Hi-C 挂载用 YaHS 或 HapHiC。也可以走 Juicer 加 3D-DNA。有近缘参考时用 RagTag 做参考引导挂载。挂完打开接触图，人工改掉明显错挂。",
          tools: ["YaHS", "HapHiC", "RagTag"]
        },
        {
          title: "分开评估",
          body: "BUSCO 看基因完整度，谱系库要选对。QUAST 看 contig 指标。Merqury 用读长 k-mer 估计 QV 和完整性。三个数回答的是三件不同的事。",
          tools: ["BUSCO", "QUAST", "Merqury"]
        }
      ],
      pipelines: [
        {
          name: "hifiasm",
          year: 2021,
          doi: "10.1038/s41592-020-01056-5",
          repo: "https://github.com/chhylp123/hifiasm",
          role: "HiFi 组装，可结合 Hi-C 或亲本数据输出单体型",
          note: "有 HiFi 时作为第一选择。异源多倍体要单独核对两套单倍型是否串到一起。"
        },
        {
          name: "Flye",
          year: 2019,
          doi: "10.1038/s41587-019-0072-8",
          repo: "https://github.com/fenderglass/Flye",
          role: "ONT 和 PacBio 长读长组装",
          note: "重复很长、覆盖不均时多试一次最小重叠参数。细菌完成图里它同样是纯长读长的入口。"
        },
        {
          name: "NextDenovo",
          year: 2024,
          doi: "10.1186/s13059-024-03252-4",
          repo: "https://github.com/Nextomics/NextDenovo",
          role: "高噪长读长的纠错和组装",
          note: "和 Flye 对同一套 ONT 数据各跑一版，用 Merqury 和 BUSCO 选，而不是只看 N50。"
        },
        {
          name: "YaHS",
          year: 2023,
          doi: "10.1093/bioinformatics/btac808",
          repo: "https://github.com/c-zhou/yahs",
          role: "用 Hi-C 把 contig 挂到染色体",
          note: "输入是组装和有效 Hi-C 接触。自动挂载之后仍要检查热图。"
        },
        {
          name: "RagTag",
          year: 2022,
          doi: "10.1186/s13059-022-02823-7",
          repo: "https://github.com/malonge/RagTag",
          role: "用近缘参考做纠错、挂载和拼接",
          note: "参考越远，挂载越容易把物种差异抹平。结果里注明用了哪一个参考。"
        },
        {
          name: "Merqury",
          year: 2020,
          doi: "10.1186/s13059-020-02134-9",
          repo: "https://github.com/marbl/merqury",
          role: "用读长 k-mer 估计组装 QV 和完整性",
          note: "k-mer 数据库来自高覆盖测序。QV 和 BUSCO 一起报。"
        }
      ],
      queryCited: "TITLE:hifiasm OR TITLE:Flye OR TITLE:NextDenovo OR TITLE:YaHS OR TITLE:Merqury OR (TITLE:BUSCO AND (TITLE:genome OR TITLE:ortholog OR TITLE:assembly))",
      queryRecent: "(TITLE:hifiasm OR TITLE:Flye OR TITLE:NextDenovo OR TITLE:YaHS) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND TITLE:\"genome assembly\" AND (TITLE:\"long-read\" OR TITLE:HiFi OR TITLE:telomere OR TITLE:plant OR TITLE:animal)"
    },
    {
      id: "annotation",
      group: "genome",
      name: "基因组注释",
      en: "Annotation",
      blurb: "真核先屏蔽重复序列，再用 BRAKER3 结合证据预测基因，功能用 eggNOG-mapper。细菌直接用 Bakta。",
      summary: "基因结构取决于重复序列处理和有没有 RNA-seq 或蛋白证据。功能注释是另一步。原核和真核不要共用一套命令。",
      steps: [
        {
          title: "真核：先处理重复序列",
          body: "植物用 EDTA 建库再屏蔽。动物常用 RepeatModeler 加 RepeatMasker。基因预测用软屏蔽后的序列，避免转座子被预测成基因。",
          tools: ["EDTA", "RepeatMasker", "RepeatModeler"]
        },
        {
          title: "真核：基因结构",
          body: "有 RNA-seq 或蛋白证据时用 BRAKER3。证据很少时，把注释标成草案，并尽量补转录组。MAKER 适合要把多种证据手工并到一起的项目。",
          tools: ["BRAKER3", "MAKER"]
        },
        {
          title: "功能注释",
          body: "eggNOG-mapper 给出直系同源和 GO、KEGG 映射。需要结构域细节时再跑 InterProScan。两种结果都可以写进 GFF 的属性列。",
          tools: ["eggNOG-mapper", "InterProScan"]
        },
        {
          title: "细菌和古菌",
          body: "常规提交前的注释用 Bakta。Prokka 仍常见于旧流程。送到 NCBI 的基因组用 PGAP，这样和公共记录一致。",
          tools: ["Bakta", "Prokka", "PGAP"]
        }
      ],
      pipelines: [
        {
          name: "BRAKER3",
          year: 2024,
          doi: "10.1101/gr.278090.123",
          repo: "https://github.com/Gaius-Augustus/BRAKER",
          role: "用 RNA-seq 和蛋白证据自动做真核基因预测",
          note: "证据越接近目标物种，外显子边界越好。跑之前完成重复序列屏蔽。"
        },
        {
          name: "EDTA",
          year: 2019,
          doi: "10.1186/s13059-019-1905-y",
          repo: "https://github.com/oushujun/EDTA",
          role: "植物全基因组转座子注释和屏蔽",
          note: "输出的软屏蔽基因组再进入 BRAKER3 或 MAKER。"
        },
        {
          name: "eggNOG-mapper",
          year: 2021,
          doi: "10.1093/molbev/msab293",
          repo: "https://github.com/eggnogdb/eggnog-mapper",
          role: "基于直系同源的功能、GO 和通路注释",
          note: "写明 eggNOG 数据库版本。它适合蛋白集合，也适合宏基因组的基因目录。"
        },
        {
          name: "Bakta",
          year: 2021,
          doi: "10.1099/mgen.0.000685",
          repo: "https://github.com/oschwengers/bakta",
          role: "细菌基因组的快速标准注释",
          note: "完成图和 MAG 都可以用。数据库要和论文里的版本一致。"
        },
        {
          name: "Prokka",
          year: 2014,
          doi: "10.1093/bioinformatics/btu153",
          repo: "https://github.com/tseemann/prokka",
          role: "原核基因组注释",
          note: "大量旧文献使用它。新的细菌基因组可以把 Bakta 作为默认，Prokka 留作对照。"
        }
      ],
      queryCited: "TITLE:BRAKER OR TITLE:Prokka OR TITLE:Bakta OR TITLE:\"eggNOG-mapper\" OR (TITLE:MAKER AND TITLE:annotation) OR (TITLE:EDTA AND TITLE:transposable)",
      queryRecent: "(TITLE:BRAKER OR TITLE:Bakta OR TITLE:Prokka OR TITLE:\"eggNOG-mapper\") AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND TITLE:\"genome annotation\" AND (TITLE:eukaryotic OR TITLE:plant OR TITLE:prokaryotic OR TITLE:pipeline OR TITLE:gene)"
    },
    {
      id: "evolution",
      group: "genome",
      name: "比较基因组与进化",
      en: "Phylogeny and synteny",
      blurb: "OrthoFinder 找同源基因，IQ-TREE2 建物种树，共线性用 MCScanX 或 WGDI，基因家族用 CAFE 5。",
      summary: "比较基因组按顺序做：同源基因、比对修剪、物种树、共线性，然后才是基因家族和选择压力。每一步的输入质量会传到下一步。",
      steps: [
        {
          title: "同源基因",
          body: "OrthoFinder 从蛋白序列给出 orthogroup 和基因树。比较之前先统一注释版本，去掉很短的碎片基因，否则单拷贝集合会被污染。",
          tools: ["OrthoFinder"]
        },
        {
          title: "比对和物种树",
          body: "单拷贝基因用 MAFFT 比对，trimAl 修剪过长的空位。IQ-TREE2 建基因树和串联物种树。基因树冲突明显时，用 ASTRAL 汇总成物种树。",
          tools: ["MAFFT", "trimAl", "IQ-TREE2", "ASTRAL"]
        },
        {
          title: "共线性",
          body: "MCScanX 做共线性块。Python 流程可以用 JCVI。植物全基因组加倍和祖先核型用 WGDI。共线性图要和物种树的方向一致。",
          tools: ["MCScanX", "JCVI", "WGDI"]
        },
        {
          title: "家族和选择压力",
          body: "CAFE 5 估计扩张与收缩。输入前去掉特别大的家族。正选择用 PAML 的 codeml，先定好前景枝，再对候选基因做检验。",
          tools: ["CAFE 5", "PAML"]
        }
      ],
      pipelines: [
        {
          name: "OrthoFinder",
          year: 2019,
          doi: "10.1186/s13059-019-1832-y",
          repo: "https://github.com/davidemms/OrthoFinder",
          role: "同源基因分组、基因树和物种树",
          note: "比较基因组的起点。单拷贝 orthogroup 再进入系统发育。"
        },
        {
          name: "IQ-TREE 2",
          year: 2020,
          doi: "10.1093/molbev/msaa015",
          repo: "https://github.com/iqtree/iqtree2",
          role: "最大似然系统发育和模型选择",
          note: "写明置换模型和超快自展的设置。基因组规模的矩阵先确认没有被修剪成只剩保守位点。"
        },
        {
          name: "ASTRAL-III",
          year: 2018,
          doi: "10.1186/s12859-018-2129-y",
          repo: "https://github.com/smirarab/ASTRAL",
          role: "用基因树汇总物种树",
          note: "适合不完全谱系分选比较强的类群。输入是 IQ-TREE2 的基因树。"
        },
        {
          name: "MCScanX",
          year: 2012,
          doi: "10.1093/nar/gkr1293",
          repo: "https://github.com/wyp1125/MCScanX",
          role: "检测基因共线性和重复类型",
          note: "被引很高的共线性工具。新的植物加倍分析经常再接到 WGDI。"
        },
        {
          name: "WGDI",
          year: 2022,
          doi: "10.1016/j.molp.2022.10.018",
          repo: "https://github.com/SunPengChuan/wgdi",
          role: "全基因组加倍、Ks 和祖先核型",
          note: "点图和 Ks 峰一起看。峰值的解释要对应具体的加倍事件。"
        },
        {
          name: "CAFE 5",
          year: 2021,
          doi: "10.1093/bioinformatics/btaa1022",
          repo: "https://github.com/hahnlab/CAFE5",
          role: "基因家族的扩张与收缩",
          note: "家族大小来自 OrthoFinder。去掉极端家族后再估计速率。"
        }
      ],
      queryCited: "TITLE:OrthoFinder OR TITLE:\"IQ-TREE\" OR TITLE:MCScanX OR TITLE:WGDI OR (TITLE:CAFE AND TITLE:\"gene family\") OR (TITLE:ASTRAL AND (TITLE:species OR TITLE:gene))",
      queryRecent: "(TITLE:Orthofinder OR TITLE:\"IQ-TREE\" OR TITLE:WGDI OR TITLE:MCScanX OR TITLE:synteny) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:phylogenomics OR TITLE:synteny) AND (TITLE:genome OR TITLE:plant OR TITLE:gene)"
    },
    {
      id: "bacteria",
      group: "genome",
      name: "细菌基因组完成图",
      en: "Complete bacterial genomes",
      blurb: "短读长加长读长用 Unicycler。纯长读长用 Flye，再 Medaka 和 Polypolish。要反复核对环时用 Trycycler。",
      summary: "完成图要回答三件事：染色体是否成环、质粒有没有单独成环、起始位点是否转到了 dnaA。注释和质量评估放在环化之后。",
      steps: [
        {
          title: "杂交组装",
          body: "同时有 Illumina 和 ONT 或 PacBio 时，Unicycler 仍是完成图的常用入口。它会尽量把染色体和质粒收成环。",
          tools: ["Unicycler"]
        },
        {
          title: "纯长读长",
          body: "只有 ONT 时用 Flye，再用 Medaka 抛光。手边有短读长就加 Polypolish。要发表、并且需要人工核对每条环的一致性时，用 Trycycler 做多次组装的共识。",
          tools: ["Flye", "Medaka", "Polypolish", "Trycycler"]
        },
        {
          title: "环和起始位点",
          body: "染色体转到 dnaA，方向与公开参考一致。质粒单独保留，用 MOB-suite 看可移动性和复制类型。覆盖度沿基因组应当大体均匀。",
          tools: ["MOB-suite", "dnaapler"]
        },
        {
          title: "注释和质量",
          body: "Bakta 做注释。CheckM2 看完整度和污染。完成图还要报告是否成环、质粒条数和平均覆盖。",
          tools: ["Bakta", "CheckM2"]
        }
      ],
      pipelines: [
        {
          name: "Unicycler",
          year: 2017,
          doi: "10.1371/journal.pcbi.1005595",
          repo: "https://github.com/rrwick/Unicycler",
          role: "Illumina 加长读长的细菌杂交组装",
          note: "短读长质量决定最后的碱基准确度。长读长负责跨过重复并成环。"
        },
        {
          name: "Trycycler",
          year: 2021,
          doi: "10.1186/s13059-021-02483-z",
          repo: "https://github.com/rrwick/Trycycler",
          role: "多次长读长组装的人工共识",
          note: "适合要仔细核对的完成图。它需要人看组装图，不是一条无人值守的命令。"
        },
        {
          name: "Polypolish",
          year: 2022,
          doi: "10.1371/journal.pcbi.1009802",
          repo: "https://github.com/rrwick/Polypolish",
          role: "用短读长抛光长读长细菌组装",
          note: "放在 Flye 和 Medaka 之后。能改掉同聚物一类的系统错误。"
        },
        {
          name: "Bakta",
          year: 2021,
          doi: "10.1099/mgen.0.000685",
          repo: "https://github.com/oschwengers/bakta",
          role: "完成图的基因、tRNA 和功能注释",
          note: "数据库版本写进方法。NCBI 提交可以再走 PGAP。"
        },
        {
          name: "CheckM2",
          year: 2023,
          doi: "10.1038/s41592-023-01940-w",
          repo: "https://github.com/chklovski/CheckM2",
          role: "估计微生物基因组的完整度和污染",
          note: "分离株完成图和宏基因组分箱都用它。非常规类群要同时看覆盖度和成环情况。"
        },
        {
          name: "MOB-suite",
          year: 2018,
          doi: "10.1099/mgen.0.000206",
          repo: "https://github.com/phac-nml/mob-suite",
          role: "质粒重建、分型和可移动性",
          note: "用来确认环状 contig 里哪些是质粒，以及它们的复制子类型。"
        }
      ],
      queryCited: "TITLE:Unicycler OR TITLE:Trycycler OR TITLE:Polypolish OR TITLE:Bakta OR TITLE:CheckM2 OR TITLE:\"MOB-suite\"",
      queryRecent: "(TITLE:Unicycler OR TITLE:Trycycler OR TITLE:Polypolish OR TITLE:Bakta OR TITLE:CheckM2) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:\"bacterial genome\" OR TITLE:\"complete genome\") AND (TITLE:assembly OR TITLE:plasmid OR TITLE:\"long-read\")"
    },
    {
      id: "pangenome",
      group: "genome",
      name: "泛基因组",
      en: "Pangenome",
      blurb: "细菌基因存在缺失用 Panaroo。图泛基因组用 minigraph-cactus。Roary 用来和旧文献对照。",
      summary: "细菌泛基因组看的是基因有或没有。动植物图泛基因组看的是序列路径。两种输入不要混用同一套结论。",
      steps: [
        {
          title: "先统一注释",
          body: "同一批细菌基因组用同一个注释流程重新注释，再做泛基因组。混用不同工具的 GFF，核心基因数会被注释差异拉开。",
          tools: ["Bakta", "Prokka"]
        },
        {
          title: "细菌基因集",
          body: "Panaroo 对污染和片段化注释更稳，作为现在的默认。Roary 被引很高，适合把新结果和旧论文对齐。核心基因、非必需基因和稀有基因的阈值写清楚。",
          tools: ["Panaroo", "Roary"]
        },
        {
          title: "图泛基因组",
          body: "要保留大的结构变异时，用 minigraph-cactus 建图。下游变异和读长回贴都针对这张图，而不是针对单一线性参考。",
          tools: ["minigraph-cactus", "PGGB"]
        },
        {
          title: "和表型或系统发育一起看",
          body: "存在缺失矩阵可以接到系统发育或简单的关联分析。关联之前先去掉克隆菌株，否则显著基因只是某个克隆群的标记。",
          tools: ["Panaroo", "IQ-TREE2"]
        }
      ],
      pipelines: [
        {
          name: "Panaroo",
          year: 2020,
          doi: "10.1186/s13059-020-02090-4",
          repo: "https://github.com/gtonkinhill/panaroo",
          role: "污染更少的细菌泛基因组",
          note: "输入是一批 GFF。新的细菌基因存在缺失分析从这里开始。"
        },
        {
          name: "Roary",
          year: 2015,
          doi: "10.1093/bioinformatics/btv421",
          repo: "https://sanger-pathogens.github.io/Roary/",
          role: "大规模原核泛基因组",
          note: "被引很高，便于和 2015 年之后的论文比较。注释碎片多时，核心基因组会偏小。"
        },
        {
          name: "Minigraph-Cactus",
          year: 2024,
          doi: "10.1038/s41587-023-01793-w",
          repo: "https://github.com/ComparativeGenomicsToolkit/cactus",
          role: "由基因组比对构建泛基因组图",
          note: "适合动植物和结构变异。方法里写明参考和图的构建版本。"
        }
      ],
      queryCited: "TITLE:Roary OR TITLE:Panaroo OR TITLE:minigraph OR TITLE:PGGB OR (TITLE:pangenome AND (TITLE:graph OR TITLE:pipeline OR TITLE:tool OR TITLE:bacterial))",
      queryRecent: "(TITLE:Panaroo OR TITLE:Roary OR TITLE:minigraph OR TITLE:PGGB OR (TITLE:pangenome AND TITLE:graph)) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND TITLE:pangenome AND (TITLE:bacteria OR TITLE:bacterial OR TITLE:graph OR TITLE:genome)"
    },
    {
      id: "fungi",
      group: "genome",
      name: "真菌基因组",
      en: "Fungal genomes",
      blurb: "组装仍按读长类型选择。注释用 Funannotate 或 BRAKER3，重复序列要单独处理，次级代谢基因簇用 antiSMASH。",
      summary: "真菌基因组比细菌重复、比植物小。注释时把重复序列、剪接和次级代谢基因簇分成三件事做。",
      steps: [
        {
          title: "组装",
          body: "HiFi 用 hifiasm，ONT 用 Flye 或 NextDenovo。评估用 BUSCO 的 fungi 谱系，同时看 Merqury 的 QV。",
          tools: ["hifiasm", "Flye", "BUSCO"]
        },
        {
          title: "重复序列和基因",
          body: "RepeatMasker 处理已知重复序列。基因结构用 Funannotate，或者用带 RNA-seq 的 BRAKER3。有转录组时，基因模型会完整很多。",
          tools: ["Funannotate", "BRAKER3", "RepeatMasker"]
        },
        {
          title: "次级代谢",
          body: "antiSMASH 预测基因簇。预测结果是候选簇，后续若要验证，走化学或分子实验，而不是再跑一次注释。",
          tools: ["antiSMASH"]
        },
        {
          title: "比较",
          body: "多个菌株用 OrthoFinder 和泛基因组思路看核心基因。系统发育用单拷贝基因加 IQ-TREE2。",
          tools: ["OrthoFinder", "IQ-TREE2"]
        }
      ],
      pipelines: [
        {
          name: "Funannotate",
          year: 2020,
          repo: "https://github.com/nextgenusfs/funannotate",
          role: "真菌基因组的基因预测、功能注释和准备提交",
          note: "社区常用流程，论文引用通常指向代码库。有 RNA-seq 时打开转录证据。"
        },
        {
          name: "BRAKER3",
          year: 2024,
          doi: "10.1101/gr.278090.123",
          repo: "https://github.com/Gaius-Augustus/BRAKER",
          role: "有 RNA-seq 或蛋白证据时的基因预测",
          note: "真菌同样适用。重复序列区域先屏蔽。"
        },
        {
          name: "BUSCO",
          year: 2021,
          doi: "10.1093/molbev/msab199",
          repo: "https://busco.ezlab.org/",
          role: "用真菌谱系评估组装和注释完整度",
          note: "写明 fungi_odb 的版本。完整度高只说明保守基因还在，不代替 QV。"
        }
      ],
      queryCited: "TITLE:Funannotate OR TITLE:antiSMASH OR (TITLE:fungal AND TITLE:annotation AND TITLE:genome)",
      queryRecent: "(TITLE:antiSMASH OR TITLE:Funannotate OR (TITLE:fungal AND TITLE:annotation)) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND TITLE:fungal AND (TITLE:annotation OR TITLE:\"secondary metabolite\" OR TITLE:biosynthetic OR TITLE:genome)"
    },
    {
      id: "metagenome",
      group: "micro",
      name: "宏基因组",
      en: "Metagenome",
      blurb: "fastp 和去宿主之后，MEGAHIT 或 metaSPAdes 组装，多个分箱工具用 DAS Tool 合并，CheckM2 评估，GTDB-Tk 分类。",
      summary: "宏基因组有两条并行的结果。一条是读长分类，得到群落组成。一条是组装和分箱，得到宏基因组组装基因组。两套数字分开报告。",
      steps: [
        {
          title: "质控和去宿主",
          body: "fastp 修剪读长。样本来自人或动植物时，用 Bowtie2 或 KneadData 去掉宿主读长。宿主基因组版本写进方法。",
          tools: ["fastp", "Bowtie2", "KneadData"]
        },
        {
          title: "组装",
          body: "复杂、数据量很大的群落用 MEGAHIT。覆盖较高、希望 contig 更长时用 metaSPAdes，并预留内存。两种组装都可以进入分箱。",
          tools: ["MEGAHIT", "metaSPAdes"]
        },
        {
          title: "分箱和合并",
          body: "至少用两种分箱：MetaBAT2、SemiBin2、CONCOCT 里选。再用 DAS Tool 合并。单个分箱工具的结果只作为合并前的输入。",
          tools: ["MetaBAT2", "SemiBin2", "CONCOCT", "DAS Tool"]
        },
        {
          title: "质量、去冗余和分类",
          body: "CheckM2 评估完整度和污染。dRep 按物种水平去冗余。GTDB-Tk 做分类，并写明 GTDB release。",
          tools: ["CheckM2", "dRep", "GTDB-Tk"]
        },
        {
          title: "群落组成和功能",
          body: "读长组成用 Kraken2 加 Bracken，或 MetaPhlAn4。功能可以从基因目录走 eggNOG-mapper，也可以用 DRAM。组成表和 MAG 表分开存放。",
          tools: ["Kraken2", "Bracken", "MetaPhlAn4", "DRAM"]
        }
      ],
      pipelines: [
        {
          name: "MEGAHIT",
          year: 2015,
          doi: "10.1093/bioinformatics/btv033",
          repo: "https://github.com/voutcn/megahit",
          role: "内存占用较低的宏基因组组装",
          note: "大规模群落的默认组装器。contig 偏碎时，换 metaSPAdes 做对照。"
        },
        {
          name: "metaSPAdes",
          year: 2017,
          doi: "10.1101/gr.213959.116",
          repo: "https://github.com/ablab/spades",
          role: "面向复杂群落的多 k-mer 组装",
          note: "同样的数据上通常比 MEGAHIT 更吃内存，contig 往往更长。"
        },
        {
          name: "MetaBAT 2",
          year: 2019,
          doi: "10.7717/peerj.7359",
          repo: "https://bitbucket.org/berkeleylab/metabat",
          role: "按覆盖度和四核苷酸频率分箱",
          note: "和 SemiBin2 或 CONCOCT 一起跑，再交给 DAS Tool。"
        },
        {
          name: "SemiBin2",
          year: 2023,
          doi: "10.1093/bioinformatics/btad209",
          repo: "https://github.com/BigDataBiology/SemiBin",
          role: "用自监督模型改进宏基因组分箱",
          note: "作为第二或第三种 binner。环境类型和模型要匹配。"
        },
        {
          name: "DAS Tool",
          year: 2018,
          doi: "10.1038/s41564-018-0171-1",
          repo: "https://github.com/cmks/DAS_Tool",
          role: "把多个分箱结果去冗余并打分合并",
          note: "分箱流程的汇合点。报告合并后的 MAG 数量和质量。"
        },
        {
          name: "GTDB-Tk",
          year: 2022,
          doi: "10.1093/bioinformatics/btac672",
          repo: "https://github.com/Ecogenomics/GTDBTk",
          role: "按 GTDB 给基因组分类",
          note: "使用 v2 程序和当前 release。2019 年的原论文被引更高，方法里两处都要能对上版本。"
        },
        {
          name: "MetaPhlAn 4",
          year: 2023,
          doi: "10.1038/s41587-023-01688-w",
          repo: "https://github.com/biobakery/MetaPhlAn",
          role: "基于标记基因的物种组成",
          note: "这是读长分类路线。它不产生 MAG。"
        },
        {
          name: "Kraken 2",
          year: 2019,
          doi: "10.1186/s13059-019-1891-0",
          repo: "https://github.com/DerrickWood/kraken2",
          role: "k-mer 精确匹配的读长分类",
          note: "丰度用 Bracken 再估计。数据库选择会决定能看到哪些类群。"
        },
        {
          name: "MetaWRAP",
          year: 2018,
          doi: "10.1186/s40168-018-0541-1",
          repo: "https://github.com/bxlab/metaWRAP",
          role: "把组装、分箱和评估包在一起的流程",
          note: "被引很高。后续维护变慢，新项目按本页的分步流程做，用它对照旧文献里的步骤。"
        }
      ],
      queryCited: "TITLE:MEGAHIT OR TITLE:metaSPAdes OR TITLE:MetaBAT OR TITLE:MetaWRAP OR TITLE:SemiBin OR TITLE:\"GTDB-Tk\" OR TITLE:CheckM OR (TITLE:Kraken AND (TITLE:metagenomic OR TITLE:metagenome))",
      queryRecent: "(TITLE:metagenome OR TITLE:metagenomic) AND (TITLE:binning OR TITLE:MAG OR TITLE:\"GTDB-Tk\" OR TITLE:SemiBin OR TITLE:MEGAHIT) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:metagenome OR TITLE:metagenomic) AND (TITLE:binning OR TITLE:assembly OR TITLE:pipeline OR TITLE:\"genome-resolved\")"
    },
    {
      id: "metatranscriptome",
      group: "micro",
      name: "宏转录组",
      en: "Metatranscriptome",
      blurb: "先去 rRNA，再把读长贴到宏基因组基因目录上定量。没有基因目录时才做从头组装。通路用 HUMAnN3。",
      summary: "宏转录组的第一问是 rRNA 还剩多少。表达量要有重复。最好已经有同一批样品的宏基因组基因目录。",
      steps: [
        {
          title: "去掉 rRNA",
          body: "SortMeRNA 按 rRNA 数据库过滤。过滤后看 rRNA 比例。比例仍然很高时，后面的功能信号会被核糖体读长占满。",
          tools: ["SortMeRNA", "RiboDetector"]
        },
        {
          title: "定量",
          body: "有宏基因组基因目录时，把读长回贴到基因上，用 featureCounts 或 Salmon 计数。没有目录时再用 rnaSPAdes 或 Trinity 做从头组装，并预期转录本会比较碎。",
          tools: ["featureCounts", "Salmon", "rnaSPAdes", "Trinity"]
        },
        {
          title: "功能和差异",
          body: "通路组成用 HUMAnN3。差异表达用 DESeq2，至少要有生物学重复。样本很少时，先把每个样本的通路相对量画出来。",
          tools: ["HUMAnN3", "DESeq2"]
        }
      ],
      pipelines: [
        {
          name: "SortMeRNA",
          year: 2012,
          doi: "10.1093/bioinformatics/bts611",
          repo: "https://github.com/sortmerna/sortmerna",
          role: "从宏转录组里去掉 rRNA 读长",
          note: "数据库用 SILVA 或工具自带的 rRNA 集，版本写进方法。"
        },
        {
          name: "HUMAnN 3",
          year: 2021,
          doi: "10.7554/eLife.65088",
          repo: "https://github.com/biobakery/humann",
          role: "物种分层的基因家族和通路定量",
          note: "bioBakery 3 论文同时覆盖 HUMAnN 3。通路数据库版本要固定。"
        },
        {
          name: "featureCounts",
          year: 2014,
          doi: "10.1093/bioinformatics/btt656",
          repo: "https://subread.sourceforge.net/",
          role: "按基因注释对比对结果计数",
          note: "基因目录是 GTF 时使用。链特异文库要打开对应参数。"
        },
        {
          name: "rnaSPAdes",
          year: 2019,
          doi: "10.1093/gigascience/giz100",
          repo: "https://github.com/ablab/spades",
          role: "转录组从头组装",
          note: "没有参考基因目录时使用。宏转录组的结果要用覆盖度过滤短碎片。"
        },
        {
          name: "Trinity",
          year: 2011,
          doi: "10.1038/nbt.1883",
          repo: "https://github.com/trinityrnaseq/trinityrnaseq",
          role: "无参考转录组组装",
          note: "被引很高的组装器。群落复杂时优先考虑回贴到宏基因组基因，而不是只交一份 Trinity 转录本。"
        }
      ],
      queryCited: "TITLE:SortMeRNA OR TITLE:HUMAnN OR (TITLE:metatranscriptome AND (TITLE:pipeline OR TITLE:analysis OR TITLE:workflow)) OR (TITLE:metatranscriptomic AND (TITLE:pipeline OR TITLE:analysis OR TITLE:workflow))",
      queryRecent: "(TITLE:metatranscriptome OR TITLE:metatranscriptomic OR TITLE:HUMAnN OR TITLE:SortMeRNA) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:metatranscriptome OR TITLE:metatranscriptomic)"
    },
    {
      id: "amplicon",
      group: "micro",
      name: "扩增子 16S 与 ITS",
      en: "Amplicon",
      blurb: "QIIME 2 加 DADA2 生成 ASV。16S 用 SILVA，ITS 用 UNITE。下游用 phyloseq 做组成和多样性。",
      summary: "现在的默认单位是 ASV，不是 97% OTU。截断长度看这份数据的质量图。分类数据库的版本写进方法。",
      steps: [
        {
          title: "导入和引物",
          body: "QIIME 2 管理整条流程。引物还在读长上时先切除。截断长度按质量下降的位置设定，每批数据单独看。",
          tools: ["QIIME 2"]
        },
        {
          title: "去噪",
          body: "DADA2 推断 ASV，并去除嵌合体。双端数据先看能否稳定合并，合并不了就用单端或调整截断。",
          tools: ["DADA2"]
        },
        {
          title: "分类",
          body: "16S 和 18S 用 SILVA。真菌 ITS 用 UNITE。分类器的数据库版本和置信阈值写进方法。",
          tools: ["SILVA", "UNITE"]
        },
        {
          title: "下游",
          body: "phyloseq 做过滤、alpha、beta 和组成图。稀释深度按样本读长分布选择，并报告丢掉了多少样本。",
          tools: ["phyloseq"]
        }
      ],
      pipelines: [
        {
          name: "QIIME 2",
          year: 2019,
          doi: "10.1038/s41587-019-0209-9",
          repo: "https://qiime2.org/",
          role: "可重复的扩增子分析环境",
          note: "用它的版本化插件记录每一步。nf-core/ampliseq 可以在集群上跑同一类流程。"
        },
        {
          name: "DADA2",
          year: 2016,
          doi: "10.1038/nmeth.3869",
          repo: "https://benjjneb.github.io/dada2/",
          role: "从扩增子错误模型推断 ASV",
          note: "QIIME 2 里调用，也可以在 R 里直接跑。截断参数来自质量图。"
        },
        {
          name: "phyloseq",
          year: 2013,
          doi: "10.1371/journal.pone.0061217",
          repo: "https://joey711.github.io/phyloseq/",
          role: "扩增子表格、多样性和作图",
          note: "导入 QIIME 2 导出的特征和分类表。过滤标准在图注里写明。"
        },
        {
          name: "vsearch",
          year: 2016,
          doi: "10.7717/peerj.2584",
          repo: "https://github.com/torognes/vsearch",
          role: "合并、去重复、嵌合体和 OTU 聚类",
          note: "需要和旧的 OTU 流程对照，或在 QIIME 2 之外做嵌合体检查时使用。"
        }
      ],
      queryCited: "TITLE:\"QIIME 2\" OR TITLE:QIIME2 OR TITLE:DADA2 OR TITLE:phyloseq OR (TITLE:mothur AND TITLE:16S) OR (TITLE:vsearch AND (TITLE:amplicon OR TITLE:metagenomic OR TITLE:16S))",
      queryRecent: "(TITLE:amplicon OR TITLE:DADA2 OR TITLE:QIIME) AND (TITLE:16S OR TITLE:microbiome OR TITLE:ITS) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:amplicon OR TITLE:\"16S rRNA\" OR TITLE:\"16S\") AND (TITLE:microbiome OR TITLE:pipeline OR TITLE:ASV OR TITLE:analysis)"
    },
    {
      id: "virome",
      group: "micro",
      name: "病毒组",
      en: "Virome",
      blurb: "组装之后用 geNomad 或 VirSorter2 识别病毒序列，CheckV 评估完整度，再按质量过滤。",
      summary: "这一类只处理已经测序的病毒序列：识别、完整度、污染和聚类。识别结果是序列证据，方法里按序列完整度描述。",
      scope: "只收录公开的计算识别和基因组质量评估。不收录病毒的扩增、拯救、合成或改造。",
      steps: [
        {
          title: "组装",
          body: "病毒颗粒富集文库或宏基因组用 metaSPAdes 或 MEGAHIT 组装。短的环状 contig 单独保留，后面用完整度工具判断。",
          tools: ["metaSPAdes", "MEGAHIT"]
        },
        {
          title: "识别",
          body: "geNomad 同时覆盖病毒和质粒等可移动元件。VirSorter2 适合再做一次病毒序列识别。两个结果取交集或并集时，规则要事先写好。",
          tools: ["geNomad", "VirSorter2", "VIBRANT"]
        },
        {
          title: "质量和聚类",
          body: "CheckV 估计完整度、污染和宿主基因比例。去掉低质量片段后再聚类和做丰度。宿主预测结果单独列表，并写明使用的工具版本。",
          tools: ["CheckV"]
        }
      ],
      pipelines: [
        {
          name: "geNomad",
          year: 2024,
          doi: "10.1038/s41587-023-01953-y",
          repo: "https://github.com/apcamargo/genomad",
          role: "识别病毒和可移动遗传元件",
          note: "作为现在的主要识别工具。输出里区分病毒和质粒。"
        },
        {
          name: "VirSorter2",
          year: 2021,
          doi: "10.1186/s40168-020-00990-y",
          repo: "https://github.com/jiarong/VirSorter2",
          role: "多种分类器识别 DNA 和 RNA 病毒序列",
          note: "和 geNomad 对照。得分阈值在方法里固定下来。"
        },
        {
          name: "CheckV",
          year: 2021,
          doi: "10.1038/s41587-020-00774-7",
          repo: "https://bitbucket.org/berkeleylab/checkv",
          role: "评估病毒基因组完整度和宿主基因污染",
          note: "聚类和丰度之前先按完整度过滤。"
        },
        {
          name: "VIBRANT",
          year: 2020,
          doi: "10.1186/s40168-020-00867-0",
          repo: "https://github.com/AnneliektH/VIBRANT",
          role: "病毒序列识别和代谢注释",
          note: "适合作为第三种识别结果。功能注释仍然是计算预测。"
        }
      ],
      queryCited: "TITLE:VirSorter OR TITLE:geNomad OR TITLE:CheckV OR TITLE:VIBRANT OR (TITLE:virome AND (TITLE:metagenome OR TITLE:identification OR TITLE:pipeline))",
      queryRecent: "(TITLE:virome OR TITLE:geNomad OR TITLE:VirSorter OR TITLE:CheckV) AND FIRST_PDATE:[2023-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND TITLE:virome AND (TITLE:metagenome OR TITLE:virus OR TITLE:analysis)"
    },
    {
      id: "rnaseq",
      group: "tx",
      name: "转录组",
      en: "RNA-seq",
      blurb: "有参考基因组时用 nf-core/rnaseq。计数后用 DESeq2 或 edgeR。没有参考时用 Trinity 做从头组装。",
      summary: "转录组先区分有没有可用的参考基因组。差异分析的设计矩阵要和取样一致，生物学重复决定能问多细的问题。",
      steps: [
        {
          title: "优先用现成流程",
          body: "nf-core/rnaseq 把质控、比对或定量、计数绑在一起，并锁定版本。集群上的正式分析从这里开始，少攒一套只在一台机器上能跑的脚本。",
          tools: ["nf-core/rnaseq"]
        },
        {
          title: "有参考的定量",
          body: "基因计数用 STAR 或 HISAT2 比对，再 featureCounts。转录本定量用 Salmon 或 kallisto，再用 tximport 汇总到基因，然后进入 DESeq2。",
          tools: ["STAR", "HISAT2", "Salmon", "kallisto"]
        },
        {
          title: "无参考",
          body: "Trinity 组装转录本，再定量。组装之前做质控。转录本冗余很高时先聚类，再做注释。",
          tools: ["Trinity"]
        },
        {
          title: "差异表达",
          body: "DESeq2 或 edgeR 按设计公式拟合。批次只有在记录可靠时才放进公式。比较的是预先写好的对照，而不是把所有基因按倍数排序后截取前几十个。",
          tools: ["DESeq2", "edgeR"]
        }
      ],
      pipelines: [
        {
          name: "nf-core",
          year: 2020,
          doi: "10.1038/s41587-020-0439-x",
          repo: "https://nf-co.re/rnaseq",
          role: "社区维护的 Nextflow 流程，转录组用 nf-core/rnaseq",
          note: "方法里写流程版本和对照基因组。同一套数据换机器时结果可重复。"
        },
        {
          name: "STAR",
          year: 2013,
          doi: "10.1093/bioinformatics/bts635",
          repo: "https://github.com/alexdobin/STAR",
          role: "RNA-seq 剪接比对",
          note: "和 featureCounts 组成基因计数路线。索引和基因组版本一起记录。"
        },
        {
          name: "Salmon",
          year: 2017,
          doi: "10.1038/nmeth.4197",
          repo: "https://github.com/COMBINE-lab/salmon",
          role: "转录本水平的快速定量",
          note: "用 tximport 汇总到基因后再做 DESeq2。偏移和转录本版本写清楚。"
        },
        {
          name: "DESeq2",
          year: 2014,
          doi: "10.1186/s13059-014-0550-8",
          repo: "https://bioconductor.org/packages/DESeq2/",
          role: "计数数据的差异表达",
          note: "输入是原始计数，不是已经标准化的表。设计公式和比较组写进方法。"
        },
        {
          name: "edgeR",
          year: 2010,
          doi: "10.1093/bioinformatics/btp616",
          repo: "https://bioconductor.org/packages/edgeR/",
          role: "计数数据的差异表达",
          note: "和 DESeq2 二选一作为主分析即可。过滤低计数基因的规则保持固定。"
        }
      ],
      queryCited: "TITLE:DESeq2 OR TITLE:edgeR OR (TITLE:Salmon AND (TITLE:transcript OR TITLE:RNA-seq OR TITLE:quantification)) OR TITLE:kallisto OR TITLE:HISAT2 OR (TITLE:\"nf-core\" AND TITLE:RNA) OR (TITLE:STAR AND TITLE:RNA-seq)",
      queryRecent: "(TITLE:\"RNA-seq\" OR TITLE:rnaseq) AND (TITLE:pipeline OR TITLE:differential OR TITLE:workflow OR TITLE:\"nf-core\") AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND TITLE:\"RNA-seq\" AND (TITLE:differential OR TITLE:pipeline OR TITLE:analysis OR TITLE:workflow)"
    },
    {
      id: "singlecell",
      group: "tx",
      name: "单细胞与空间转录组",
      en: "Single cell and spatial",
      blurb: "10x 数据用 Cell Ranger 或 STARsolo 定量，然后用 Scanpy 或 Seurat 做过滤、整合和聚类。空间数据用 Squidpy。",
      summary: "单细胞先把定量和细胞过滤做扎实。聚类编号本身不是结论，标记基因要能回到细胞类型。",
      steps: [
        {
          title: "定量",
          body: "10x 基因组学文库用 Cell Ranger，或用 STARsolo 得到与之可比的计数矩阵。流程版本和参考转录本一起记录。nf-core/scrnaseq 适合在集群上固定这步。",
          tools: ["Cell Ranger", "STARsolo", "nf-core/scrnaseq"]
        },
        {
          title: "过滤和整合",
          body: "Scanpy 或 Seurat 去掉低质量细胞和高线粒体比例的细胞，再评估双细胞。多个批次用选定的整合方法，并报告整合前后的混合程度。",
          tools: ["Scanpy", "Seurat"]
        },
        {
          title: "聚类和标记",
          body: "在整合后的空间里聚类。标记基因同时看已知细胞类型标志和差异基因。分辨率的选择在补充材料里说明。",
          tools: ["Scanpy", "Seurat"]
        },
        {
          title: "空间",
          body: "Visium 一类数据用 Space Ranger 定量，再用 Squidpy 做邻域和空间统计。切片方向、分辨率和组织学图像先核对，再解释空间聚集。",
          tools: ["Space Ranger", "Squidpy"]
        }
      ],
      pipelines: [
        {
          name: "Scanpy",
          year: 2018,
          doi: "10.1186/s13059-017-1382-0",
          repo: "https://github.com/scverse/scanpy",
          role: "Python 单细胞质控、整合、聚类和作图",
          note: "和 AnnData 一起保存对象。大队列优先走这条，便于接到 scverse 的其他工具。"
        },
        {
          name: "Seurat",
          year: 2019,
          doi: "10.1016/j.cell.2019.05.031",
          repo: "https://satijalab.org/seurat/",
          role: "R 单细胞整合与聚类",
          note: "v3 论文是常用引用。使用 v4 或 v5 时，在方法里写实际的软件版本。"
        },
        {
          name: "Squidpy",
          year: 2022,
          doi: "10.1038/s41592-021-01358-2",
          repo: "https://github.com/scverse/squidpy",
          role: "空间组学的邻域和图分析",
          note: "接在 Space Ranger 或成像定量之后。和 Scanpy 共用 AnnData。"
        }
      ],
      queryCited: "TITLE:Scanpy OR TITLE:Seurat OR TITLE:Squidpy OR TITLE:STARsolo OR TITLE:\"Cell Ranger\"",
      queryRecent: "(TITLE:single-cell OR TITLE:\"spatial transcriptomics\") AND (TITLE:pipeline OR TITLE:analysis OR TITLE:Scanpy OR TITLE:Seurat) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:\"single-cell\" OR TITLE:\"spatial transcriptomics\") AND (TITLE:analysis OR TITLE:pipeline OR TITLE:best OR TITLE:tutorial)"
    },
    {
      id: "epigenome",
      group: "tx",
      name: "表观基因组",
      en: "Epigenome",
      blurb: "ATAC 和 ChIP 用 nf-core 流程，峰用 MACS。甲基化用 Bismark。Hi-C 用 HiC-Pro 或 Juicer。",
      summary: "表观数据先确认实验对照是否存在。ChIP 需要 input，ATAC 要看片段长度，甲基化要看转化率，Hi-C 要看有效接触的数量。",
      steps: [
        {
          title: "ATAC 和 ChIP",
          body: "nf-core/atacseq 或 nf-core/chipseq 做比对和过滤。呼峰用 MACS2 或 MACS3。ChIP 带上 input 或 IgG。ATAC 检查 TSS 富集和核小体片段分布。",
          tools: ["nf-core/atacseq", "nf-core/chipseq", "MACS2"]
        },
        {
          title: "亚硫酸盐甲基化",
          body: "Bismark 做比对和甲基化调用。报告转化效率和覆盖度阈值。差异甲基化在区域水平汇总后再比较分组。",
          tools: ["Bismark"]
        },
        {
          title: "Hi-C",
          body: "Juicer 或 HiC-Pro 处理接触。分辨率由有效接触数决定。结构变异和 TAD 的调用写明工具和分辨率。",
          tools: ["Juicer", "HiC-Pro", "pairtools"]
        },
        {
          title: "信号图",
          body: "deepTools 做覆盖度矩阵、热图和样本相关。比较之前统一测序深度或使用流程自带的标准化。",
          tools: ["deepTools"]
        }
      ],
      pipelines: [
        {
          name: "MACS",
          year: 2008,
          doi: "10.1186/gb-2008-9-9-r137",
          repo: "https://github.com/macs3-project/MACS",
          role: "ChIP-seq 和 ATAC-seq 呼峰",
          note: "现在运行的是 MACS2 或 MACS3。2008 年论文是方法来源。对照样本和 q 值写进方法。"
        },
        {
          name: "Bismark",
          year: 2011,
          doi: "10.1093/bioinformatics/btr167",
          repo: "https://github.com/FelixKrueger/Bismark",
          role: "亚硫酸盐测序的比对和甲基化调用",
          note: "链方向和基因组制备方式要和文库一致。"
        },
        {
          name: "HiC-Pro",
          year: 2015,
          doi: "10.1186/s13059-015-0831-x",
          repo: "https://github.com/nservant/HiC-Pro",
          role: "Hi-C 比对、过滤和接触矩阵",
          note: "和 Juicer 二选一作为主流程。酶切位点和基因组版本固定。"
        },
        {
          name: "deepTools",
          year: 2016,
          doi: "10.1093/nar/gkw257",
          repo: "https://deeptools.readthedocs.io/",
          role: "覆盖度矩阵、指纹图和热图",
          note: "用于 ChIP、ATAC 和 RNA-seq 信号的质控图。"
        }
      ],
      queryCited: "TITLE:Bismark OR TITLE:\"HiC-Pro\" OR TITLE:deepTools OR TITLE:\"MACS2\" OR (TITLE:MACS AND TITLE:ChIP) OR (TITLE:\"nf-core\" AND (TITLE:ATAC OR TITLE:ChIP OR TITLE:methylseq OR TITLE:\"Hi-C\"))",
      queryRecent: "(TITLE:\"ATAC-seq\" OR TITLE:\"ChIP-seq\" OR TITLE:\"Hi-C\" OR TITLE:methylation OR TITLE:Bismark OR TITLE:\"MACS2\") AND (TITLE:pipeline OR TITLE:workflow OR TITLE:\"nf-core\") AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:\"ATAC-seq\" OR TITLE:\"ChIP-seq\" OR TITLE:\"Hi-C\" OR TITLE:\"DNA methylation\") AND (TITLE:analysis OR TITLE:pipeline OR TITLE:methods)"
    },
    {
      id: "variant",
      group: "other",
      name: "变异与群体遗传",
      en: "Variants",
      blurb: "BWA-MEM2 比对，GATK 或 DeepVariant 叫变异。群体质控和 PCA 用 PLINK，关联用 GEMMA 或 GCTA。",
      summary: "变异检测先固定参考基因组和已知位点库。群体分析先去掉亲缘和批次，再做关联。",
      steps: [
        {
          title: "比对和重复",
          body: "短读长用 BWA-MEM2 比对到选定参考。按文库规则标记 PCR 重复。参考版本在整个项目里保持不变。",
          tools: ["BWA-MEM2"]
        },
        {
          title: "叫变异",
          body: "群体样本用 GATK HaplotypeCaller 的 GVCF 路线，再联合基因分型。也可以用 DeepVariant 得到单样本调用，再合并。过滤用 VQSR 或事先固定的硬过滤。",
          tools: ["GATK", "DeepVariant"]
        },
        {
          title: "位点质控",
          body: "看缺失率、等位基因频率、Ti/Tv 和杂合度。PLINK 做样本和位点过滤，并做 PCA。离群样本先核对是否弄错身份。",
          tools: ["PLINK"]
        },
        {
          title: "关联和遗传力",
          body: "有亲缘或群体结构时用 GEMMA 或 GCTA 的混合模型。协变量至少包含主成分。显著阈值按检验次数设定。",
          tools: ["GEMMA", "GCTA"]
        }
      ],
      pipelines: [
        {
          name: "GATK",
          year: 2010,
          doi: "10.1101/gr.107524.110",
          repo: "https://gatk.broadinstitute.org/",
          role: "短读长胚系变异的 GVCF 联合调用",
          note: "方法里写 GATK 大版本和最佳实践对应的年份。硬过滤阈值一旦选定就固定。"
        },
        {
          name: "DeepVariant",
          year: 2018,
          doi: "10.1038/nbt.4235",
          repo: "https://github.com/google/deepvariant",
          role: "深度学习单样本变异调用",
          note: "模型要和测序仪、读长类型匹配。群体分析仍要做联合和质控。"
        },
        {
          name: "BWA",
          year: 2009,
          doi: "10.1093/bioinformatics/btp324",
          repo: "https://github.com/lh3/bwa",
          role: "短读长比对，现行常用 BWA-MEM2",
          note: "2009 年论文是算法来源。新项目跑 BWA-MEM2，并记录索引。"
        },
        {
          name: "PLINK",
          year: 2007,
          doi: "10.1086/519795",
          repo: "https://www.cog-genomics.org/plink/2.0/",
          role: "基因型质控、PCA 和关联的基础操作",
          note: "大规模数据用 PLINK 2。过滤前后的样本数、位点数写进补充表。"
        },
        {
          name: "GCTA",
          year: 2011,
          doi: "10.1016/j.ajhg.2010.11.011",
          repo: "https://yanglab.westlake.edu.cn/software/gcta/",
          role: "遗传关系和遗传力",
          note: "和 GEMMA 一样，用来处理群体结构和亲缘。表型定义要先固定。"
        }
      ],
      queryCited: "(TITLE:\"Genome Analysis Toolkit\" OR (TITLE:GATK AND (TITLE:variant OR TITLE:HaplotypeCaller))) OR TITLE:DeepVariant OR (TITLE:\"Second-generation PLINK\" OR (TITLE:PLINK AND (TITLE:GWAS OR TITLE:genotype OR TITLE:genome))) OR (TITLE:GCTA AND TITLE:genome) OR TITLE:\"BWA-MEM\" OR (TITLE:\"Burrows-Wheeler\" AND TITLE:alignment)",
      queryRecent: "(TITLE:DeepVariant OR TITLE:GATK OR TITLE:\"variant calling\" OR TITLE:GWAS) AND (TITLE:pipeline OR TITLE:calling OR TITLE:workflow) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:\"variant calling\" OR TITLE:GWAS) AND (TITLE:pipeline OR TITLE:sequencing OR TITLE:genome OR TITLE:analysis)"
    },
    {
      id: "proteome",
      group: "other",
      name: "蛋白质组",
      en: "Proteome",
      blurb: "DDA 用 MaxQuant 或 MSFragger。DIA 用 DIA-NN。搜库用目标物种的蛋白序列，并加上污染库。",
      summary: "蛋白质组先分清数据采集是 DDA 还是 DIA。鉴定和定量的数据库、污染序列和错误发现率是方法的核心。",
      steps: [
        {
          title: "DDA 搜库",
          body: "MaxQuant 或 MSFragger 加 FragPipe 搜索。序列库用目标物种的蛋白组，加上常见污染蛋白。母离子和碎片容差与仪器匹配。",
          tools: ["MaxQuant", "MSFragger", "FragPipe"]
        },
        {
          title: "DIA",
          body: "DIA-NN 做谱图库搜索或库自由搜索。实验库和预测库不要在一次比较里混用标准。",
          tools: ["DIA-NN"]
        },
        {
          title: "定量表",
          body: "蛋白强度在缺失值处理之后再比较分组。缺失是随机缺失还是低于检测限，决定填补方式。分组至少有重复。",
          tools: ["MaxQuant", "DIA-NN"]
        }
      ],
      pipelines: [
        {
          name: "MaxQuant",
          year: 2008,
          doi: "10.1038/nbt.1511",
          repo: "https://www.maxquant.org/",
          role: "DDA 数据的鉴定和无标记定量",
          note: "被引很高的标准流程。记录版本、酶切和修饰设置。"
        },
        {
          name: "MSFragger",
          year: 2017,
          doi: "10.1038/nmeth.4256",
          repo: "https://github.com/Nesvilab/MSFragger",
          role: "快速开放式或限定式肽段搜索",
          note: "通常放在 FragPipe 里跑。开放式搜索和常规搜索的目的不同，分开报告。"
        },
        {
          name: "DIA-NN",
          year: 2020,
          doi: "10.1038/s41592-019-0638-x",
          repo: "https://github.com/vdemichev/DiaNN",
          role: "DIA 数据的鉴定和定量",
          note: "写明使用的是实验谱图库还是预测库，以及软件版本。"
        }
      ],
      queryCited: "TITLE:MaxQuant OR TITLE:MSFragger OR TITLE:\"DIA-NN\" OR TITLE:FragPipe",
      queryRecent: "(TITLE:\"DIA-NN\" OR TITLE:MaxQuant OR TITLE:MSFragger OR TITLE:proteomics) AND (TITLE:workflow OR TITLE:pipeline OR TITLE:quantification OR TITLE:DIA) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND TITLE:proteomics AND (TITLE:workflow OR TITLE:pipeline OR TITLE:\"mass spectrometry\" OR TITLE:DIA OR TITLE:quantification)"
    },
    {
      id: "metabolome",
      group: "other",
      name: "代谢组",
      en: "Metabolome",
      blurb: "峰检测用 XCMS 或 MS-DIAL。谱图网络用 GNPS。分子式和结构用 SIRIUS。统计用 MetaboAnalyst。",
      summary: "代谢组先看 QC 样品是否聚在一起。鉴定和定量分开：一个峰没有谱图支持时，就按质荷比和保留时间报告。",
      steps: [
        {
          title: "峰检测和对齐",
          body: "XCMS 或 MS-DIAL 从原始数据提取峰、对齐和去卷积。QC 样品的变异先看，再决定这批数据能不能比较分组。",
          tools: ["XCMS", "MS-DIAL"]
        },
        {
          title: "鉴定",
          body: "GNPS 做谱图网络和谱库匹配。SIRIUS 推断分子式和结构候选。鉴定等级按谱图、标准和仅有精确质量三级分开写。",
          tools: ["GNPS", "SIRIUS"]
        },
        {
          title: "统计",
          body: "MetaboAnalyst 做归一化、多变量图和通路富集。内标和稀释倍数在归一化之前处理。通路结果依赖鉴定正确的代谢物集合。",
          tools: ["MetaboAnalyst"]
        }
      ],
      pipelines: [
        {
          name: "XCMS",
          year: 2006,
          doi: "10.1021/ac051437y",
          repo: "https://bioconductor.org/packages/xcms/",
          role: "LC-MS 峰检测、对齐和填充",
          note: "参数按色谱峰宽调整。处理前后用 QC 样品检查。"
        },
        {
          name: "MS-DIAL",
          year: 2015,
          doi: "10.1038/nmeth.3393",
          repo: "https://prime.psc.riken.jp/compms/msdial/main.html",
          role: "非靶向代谢组的峰识别和谱库注释",
          note: "图形界面适合把整批样品一次处理完。导出表时保留峰编号。"
        },
        {
          name: "GNPS",
          year: 2016,
          doi: "10.1038/nbt.3597",
          repo: "https://gnps.ucsd.edu/",
          role: "质谱谱图网络和社区谱库",
          note: "适合发现相关化合物。匹配水平按谱库相似度和是否有标准品区分。"
        },
        {
          name: "SIRIUS",
          year: 2019,
          doi: "10.1038/s41592-019-0344-8",
          repo: "https://bio.informatik.uni-jena.de/software/sirius/",
          role: "由串联谱推断分子式和结构候选",
          note: "SIRIUS 4 是常用引用。候选结构需要和保留时间、标准品或文献一起判断。"
        }
      ],
      queryCited: "TITLE:XCMS OR TITLE:\"MS-DIAL\" OR (TITLE:GNPS AND (TITLE:mass OR TITLE:metabolomic OR TITLE:molecular)) OR (TITLE:SIRIUS AND (TITLE:metabolite OR TITLE:\"molecular formula\" OR TITLE:mass)) OR TITLE:MetaboAnalyst",
      queryRecent: "(TITLE:metabolomics OR TITLE:metabolome OR TITLE:XCMS OR TITLE:\"MS-DIAL\") AND (TITLE:workflow OR TITLE:pipeline OR TITLE:annotation) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:metabolomics OR TITLE:metabolome) AND (TITLE:workflow OR TITLE:annotation OR TITLE:pipeline OR TITLE:\"mass spectrometry\")"
    },
    {
      id: "multiomics",
      group: "other",
      name: "多组学整合",
      en: "Multi-omics",
      blurb: "同一样品的多层数据，用 MOFA2 做无监督因子，用 mixOmics 的 DIABLO 做有分组的整合。网络相关用 WGCNA。",
      summary: "整合之前先确认样品是配对的。每一层自己的质控做完，再放到同一个模型里。相关和因果分开写。",
      steps: [
        {
          title: "对齐样品",
          body: "每一层组学先做本层的过滤和归一化。只保留各层都测到的样品。批次若与分组完全重合，整合模型无法把它们分开。",
          tools: ["MOFA2", "mixOmics"]
        },
        {
          title: "无监督因子",
          body: "MOFA2 找出跨组学的潜在因子。看每个因子解释了哪一层的多少方差，再把因子和已知协变量做相关。",
          tools: ["MOFA2"]
        },
        {
          title: "有分组的整合",
          body: "已经有明确分组时，用 mixOmics 的 DIABLO 找能区分分组的跨组学特征。成分数用交叉验证选择。",
          tools: ["mixOmics"]
        },
        {
          title: "相关网络",
          body: "WGCNA 在一层数据里建共表达或共变化模块，再和另一层的性状或通路相关。模块要做稳定性。相关结果写成相关。",
          tools: ["WGCNA"]
        }
      ],
      pipelines: [
        {
          name: "MOFA2",
          year: 2020,
          doi: "10.1186/s13059-020-02015-1",
          repo: "https://biofam.github.io/MOFA2/",
          role: "多层组学的无监督因子分析",
          note: "论文中的方法名是 MOFA+。适合探索未知因子，也用于单细胞多模态。"
        },
        {
          name: "mixOmics",
          year: 2017,
          doi: "10.1371/journal.pcbi.1005752",
          repo: "https://mixomics.org/",
          role: "有监督的多组学特征选择和 DIABLO 整合",
          note: "分组明确时使用。特征数远大于样品数时，交叉验证是方法的一部分。"
        },
        {
          name: "WGCNA",
          year: 2008,
          doi: "10.1186/1471-2105-9-559",
          repo: "https://horvath.genetics.ucla.edu/html/CoexpressionNetwork/Rpackages/WGCNA/",
          role: "加权共表达或共变化网络",
          note: "软阈值按无标度拟合选择。模块和性状的相关要报告样品数。"
        }
      ],
      queryCited: "(TITLE:MOFA AND (TITLE:omics OR TITLE:integration OR TITLE:factor)) OR TITLE:mixOmics OR TITLE:WGCNA OR (TITLE:\"multi-omics\" AND (TITLE:integration OR TITLE:factor))",
      queryRecent: "(TITLE:\"multi-omics\" OR TITLE:multiomics OR TITLE:MOFA OR TITLE:mixOmics) AND (TITLE:integration OR TITLE:factor OR TITLE:analysis) AND FIRST_PDATE:[2024-01-01 TO 2027-12-31]",
      queryReview: "PUB_TYPE:review AND (TITLE:\"multi-omics\" OR TITLE:multiomics) AND (TITLE:integration OR TITLE:analysis)"
    }
  ]
};
