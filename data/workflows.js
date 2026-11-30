window.WORKFLOWS = {
  qc: [
    {
      name: "nf-core/fetchngs",
      kind: "Nextflow",
      role: "从 SRA、ENA 等公开库下载测序数据，并做 FastQC 和 MultiQC。",
      repo: "https://github.com/nf-core/fetchngs",
      home: "https://nf-co.re/fetchngs",
      command: "nextflow run nf-core/fetchngs -profile docker --input ids.csv --outdir results"
    },
    {
      name: "nf-core/nanoseq",
      kind: "Nextflow",
      role: "长读长 cDNA、RNA 或 DNA 的质控、比对和定量。",
      repo: "https://github.com/nf-core/nanoseq",
      home: "https://nf-co.re/nanoseq",
      command: "nextflow run nf-core/nanoseq -profile docker --input samplesheet.csv --fasta genome.fa --outdir results"
    }
  ],
  assembly: [
    {
      name: "nf-core/genomeassembler",
      kind: "Nextflow",
      role: "真核基因组组装，覆盖 HiFi、ONT 和 Hi-C 挂载。",
      repo: "https://github.com/nf-core/genomeassembler",
      home: "https://nf-co.re/genomeassembler",
      command: "nextflow run nf-core/genomeassembler -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "verkko",
      kind: "Snakemake",
      role: "用 HiFi 和超长 ONT 做端粒到端粒组装。",
      repo: "https://github.com/marbl/verkko",
      home: "https://github.com/marbl/verkko",
      command: "verkko -d asm --hifi hifi.fastq.gz --nano ont.fastq.gz"
    },
    {
      name: "HapHiC",
      kind: "Python",
      role: "用 Hi-C 接触图把 contig 挂到染色体。",
      repo: "https://github.com/zengxiaofei/HapHiC",
      home: "https://github.com/zengxiaofei/HapHiC",
      command: "haphic pipeline --threads 16 draft.fa hic.bam"
    },
    {
      name: "nf-core/genomeqc",
      kind: "Nextflow",
      role: "汇总组装的连续性、完整性和污染指标。",
      repo: "https://github.com/nf-core/genomeqc",
      home: "https://nf-co.re/genomeqc",
      command: "nextflow run nf-core/genomeqc -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  annotation: [
    {
      name: "nf-core/genomeannotation",
      kind: "Nextflow",
      role: "真核基因组的重复序列屏蔽、基因模型构建和功能注释。",
      repo: "https://github.com/nf-core/genomeannotation",
      home: "https://nf-co.re/genomeannotation",
      command: "nextflow run nf-core/genomeannotation -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/proteinfamilies",
      kind: "Nextflow",
      role: "从蛋白序列聚类出家族，并给出功能注释。",
      repo: "https://github.com/nf-core/proteinfamilies",
      home: "https://nf-co.re/proteinfamilies",
      command: "nextflow run nf-core/proteinfamilies -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  evolution: [
    {
      name: "nf-core/genephylo",
      kind: "Nextflow",
      role: "从同源基因比对构建基因树。",
      repo: "https://github.com/nf-core/genephylo",
      home: "https://nf-co.re/genephylo",
      command: "nextflow run nf-core/genephylo -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/pairgenomealign",
      kind: "Nextflow",
      role: "两个基因组之间的全基因组比对。",
      repo: "https://github.com/nf-core/pairgenomealign",
      home: "https://nf-co.re/pairgenomealign",
      command: "nextflow run nf-core/pairgenomealign -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/multiplesequencealign",
      kind: "Nextflow",
      role: "多条序列的比对流程。",
      repo: "https://github.com/nf-core/multiplesequencealign",
      home: "https://nf-co.re/multiplesequencealign",
      command: "nextflow run nf-core/multiplesequencealign -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  bacteria: [
    {
      name: "nf-core/bacass",
      kind: "Nextflow",
      role: "细菌基因组的短读长、长读长和混合组装。",
      repo: "https://github.com/nf-core/bacass",
      home: "https://nf-co.re/bacass",
      command: "nextflow run nf-core/bacass -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "dnaapler",
      kind: "Python",
      role: "把完成图的染色体起点统一旋转到 dnaA。",
      repo: "https://github.com/gbouras13/dnaapler",
      home: "https://github.com/gbouras13/dnaapler",
      command: "dnaapler chromosome --input assembly.fasta --output dnaapler_out"
    }
  ],
  pangenome: [
    {
      name: "nf-core/pangenome",
      kind: "Nextflow",
      role: "基于 PGGB 的泛基因组图构建流程。",
      repo: "https://github.com/nf-core/pangenome",
      home: "https://nf-co.re/pangenome",
      command: "nextflow run nf-core/pangenome -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "pggb",
      kind: "命令行",
      role: "泛基因组图的参考实现，包含比对、分图和变异调用。",
      repo: "https://github.com/pangenome/pggb",
      home: "https://github.com/pangenome/pggb",
      command: "pggb -i genomes.fa.gz -n 10 -t 16 -o pggb_out"
    }
  ],
  fungi: [
    {
      name: "funannotate",
      kind: "Python",
      role: "真菌基因组注释，从重复序列到基因模型和功能。",
      repo: "https://github.com/nextgenusfs/funannotate",
      home: "https://github.com/nextgenusfs/funannotate",
      command: "funannotate predict -i genome.fasta -o funannotate_out -s \"Genus species\""
    },
    {
      name: "nf-core/genomeannotation",
      kind: "Nextflow",
      role: "真菌也可以走的真核基因结构注释流程。",
      repo: "https://github.com/nf-core/genomeannotation",
      home: "https://nf-co.re/genomeannotation",
      command: "nextflow run nf-core/genomeannotation -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/funcscan",
      kind: "Nextflow",
      role: "在组装序列里注释生物合成基因簇。",
      repo: "https://github.com/nf-core/funcscan",
      home: "https://nf-co.re/funcscan",
      command: "nextflow run nf-core/funcscan -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  metagenome: [
    {
      name: "nf-core/mag",
      kind: "Nextflow",
      role: "宏基因组组装、分箱、质量评估和物种注释。",
      repo: "https://github.com/nf-core/mag",
      home: "https://nf-co.re/mag",
      command: "nextflow run nf-core/mag -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/taxprofiler",
      kind: "Nextflow",
      role: "读段水平的物种分类和丰度估计。",
      repo: "https://github.com/nf-core/taxprofiler",
      home: "https://nf-co.re/taxprofiler",
      command: "nextflow run nf-core/taxprofiler -profile docker --input samplesheet.csv --databases databases.csv --outdir results"
    },
    {
      name: "anvi'o",
      kind: "Python",
      role: "分箱精修、代谢通路和比较基因组的分析平台。",
      repo: "https://github.com/merenlab/anvio",
      home: "https://anvio.org/",
      command: "anvi-gen-contigs-database -f contigs.fa -o contigs.db"
    },
    {
      name: "nf-core/detaxizer",
      kind: "Nextflow",
      role: "去掉样本里来自宿主的读段。",
      repo: "https://github.com/nf-core/detaxizer",
      home: "https://nf-co.re/detaxizer",
      command: "nextflow run nf-core/detaxizer -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/funcscan",
      kind: "Nextflow",
      role: "在宏基因组组装里注释生物合成基因簇。",
      repo: "https://github.com/nf-core/funcscan",
      home: "https://nf-co.re/funcscan",
      command: "nextflow run nf-core/funcscan -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  metatranscriptome: [
    {
      name: "nf-core/metatdenovo",
      kind: "Nextflow",
      role: "无参考基因组时的宏转录组组装、定量和注释。",
      repo: "https://github.com/nf-core/metatdenovo",
      home: "https://nf-co.re/metatdenovo",
      command: "nextflow run nf-core/metatdenovo -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  amplicon: [
    {
      name: "nf-core/ampliseq",
      kind: "Nextflow",
      role: "16S、ITS、18S 扩增子的质控、去噪和多样性分析。",
      repo: "https://github.com/nf-core/ampliseq",
      home: "https://nf-co.re/ampliseq",
      command: "nextflow run nf-core/ampliseq -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "QIIME 2",
      kind: "Python",
      role: "扩增子分析平台，包含去噪、分类和多样性。",
      repo: "https://github.com/qiime2/qiime2",
      home: "https://qiime2.org/",
      command: "qiime tools import --type \"SampleData[PairedEndSequencesWithQuality]\" --input-path manifest.tsv --output-path demux.qza"
    }
  ],
  virome: [
    {
      name: "nf-core/viralmetagenome",
      kind: "Nextflow",
      role: "从宏基因组读段里识别病毒序列，并整理成基因组。",
      repo: "https://github.com/nf-core/viralmetagenome",
      home: "https://nf-co.re/viralmetagenome",
      command: "nextflow run nf-core/viralmetagenome -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/phageannotator",
      kind: "Nextflow",
      role: "给噬菌体基因组做基因注释。",
      repo: "https://github.com/nf-core/phageannotator",
      home: "https://nf-co.re/phageannotator",
      command: "nextflow run nf-core/phageannotator -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  rnaseq: [
    {
      name: "nf-core/rnaseq",
      kind: "Nextflow",
      role: "有参考基因组时的转录组质控、比对和定量。",
      repo: "https://github.com/nf-core/rnaseq",
      home: "https://nf-co.re/rnaseq",
      command: "nextflow run nf-core/rnaseq -profile docker --input samplesheet.csv --fasta genome.fa --gtf genes.gtf --outdir results"
    },
    {
      name: "nf-core/denovotranscript",
      kind: "Nextflow",
      role: "没有参考基因组时的转录组组装。",
      repo: "https://github.com/nf-core/denovotranscript",
      home: "https://nf-co.re/denovotranscript",
      command: "nextflow run nf-core/denovotranscript -profile docker --input samplesheet.csv --outdir results"
    },
    {
      name: "nf-core/smrnaseq",
      kind: "Nextflow",
      role: "小 RNA 的质控和定量。",
      repo: "https://github.com/nf-core/smrnaseq",
      home: "https://nf-co.re/smrnaseq",
      command: "nextflow run nf-core/smrnaseq -profile docker --input samplesheet.csv --fasta genome.fa --outdir results"
    },
    {
      name: "nf-core/isoseq",
      kind: "Nextflow",
      role: "PacBio Iso-Seq 全长转录本的处理。",
      repo: "https://github.com/nf-core/isoseq",
      home: "https://nf-co.re/isoseq",
      command: "nextflow run nf-core/isoseq -profile docker --input samplesheet.csv --fasta genome.fa --outdir results"
    },
    {
      name: "nf-core/riboseq",
      kind: "Nextflow",
      role: "核糖体图谱的质控、比对和读段位置分析。",
      repo: "https://github.com/nf-core/riboseq",
      home: "https://nf-co.re/riboseq",
      command: "nextflow run nf-core/riboseq -profile docker --input samplesheet.csv --fasta genome.fa --gtf genes.gtf --outdir results"
    },
    {
      name: "rna-seq-star-deseq2",
      kind: "Snakemake",
      role: "STAR 比对和 DESeq2 差异分析。",
      repo: "https://github.com/snakemake-workflows/rna-seq-star-deseq2",
      home: "https://github.com/snakemake-workflows/rna-seq-star-deseq2",
      command: "snakemake --cores 8 --use-conda"
    }
  ],
  singlecell: [
    {
      name: "nf-core/scrnaseq",
      kind: "Nextflow",
      role: "单细胞 RNA 测序的质控、定量和细胞矩阵。",
      repo: "https://github.com/nf-core/scrnaseq",
      home: "https://nf-co.re/scrnaseq",
      command: "nextflow run nf-core/scrnaseq -profile docker --input samplesheet.csv --fasta genome.fa --gtf genes.gtf --outdir results"
    },
    {
      name: "nf-core/scdownstream",
      kind: "Nextflow",
      role: "单细胞矩阵的下游整合、聚类和标记基因。",
      repo: "https://github.com/nf-core/scdownstream",
      home: "https://nf-co.re/scdownstream",
      command: "nextflow run nf-core/scdownstream -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  epigenome: [
    {
      name: "nf-core/atacseq",
      kind: "Nextflow",
      role: "ATAC-seq 的比对、峰检测和质控。",
      repo: "https://github.com/nf-core/atacseq",
      home: "https://nf-co.re/atacseq",
      command: "nextflow run nf-core/atacseq -profile docker --input samplesheet.csv --fasta genome.fa --gtf genes.gtf --outdir results"
    },
    {
      name: "nf-core/chipseq",
      kind: "Nextflow",
      role: "ChIP-seq 的比对、峰检测和质控。",
      repo: "https://github.com/nf-core/chipseq",
      home: "https://nf-co.re/chipseq",
      command: "nextflow run nf-core/chipseq -profile docker --input samplesheet.csv --fasta genome.fa --gtf genes.gtf --outdir results"
    },
    {
      name: "nf-core/cutandrun",
      kind: "Nextflow",
      role: "CUT&RUN 的比对、峰检测和质控。",
      repo: "https://github.com/nf-core/cutandrun",
      home: "https://nf-co.re/cutandrun",
      command: "nextflow run nf-core/cutandrun -profile docker --input samplesheet.csv --fasta genome.fa --gtf genes.gtf --outdir results"
    },
    {
      name: "nf-core/methylseq",
      kind: "Nextflow",
      role: "亚硫酸盐测序的甲基化定量。",
      repo: "https://github.com/nf-core/methylseq",
      home: "https://nf-co.re/methylseq",
      command: "nextflow run nf-core/methylseq -profile docker --input samplesheet.csv --fasta genome.fa --outdir results"
    },
    {
      name: "nf-core/hic",
      kind: "Nextflow",
      role: "Hi-C 的比对、接触矩阵和区室分析。",
      repo: "https://github.com/nf-core/hic",
      home: "https://nf-co.re/hic",
      command: "nextflow run nf-core/hic -profile docker --input samplesheet.csv --fasta genome.fa --outdir results"
    }
  ],
  variant: [
    {
      name: "nf-core/sarek",
      kind: "Nextflow",
      role: "胚系和体细胞变异检测，覆盖多种测序类型。",
      repo: "https://github.com/nf-core/sarek",
      home: "https://nf-co.re/sarek",
      command: "nextflow run nf-core/sarek -profile docker --input samplesheet.csv --fasta genome.fa --tools haplotypecaller --outdir results"
    },
    {
      name: "dna-seq-gatk-variant-calling",
      kind: "Snakemake",
      role: "GATK 胚系变异检测。",
      repo: "https://github.com/snakemake-workflows/dna-seq-gatk-variant-calling",
      home: "https://github.com/snakemake-workflows/dna-seq-gatk-variant-calling",
      command: "snakemake --cores 8 --use-conda"
    },
    {
      name: "nf-core/rnavar",
      kind: "Nextflow",
      role: "从 RNA-seq 里检测变异。",
      repo: "https://github.com/nf-core/rnavar",
      home: "https://nf-co.re/rnavar",
      command: "nextflow run nf-core/rnavar -profile docker --input samplesheet.csv --fasta genome.fa --gtf genes.gtf --outdir results"
    },
    {
      name: "nf-core/gwas",
      kind: "Nextflow",
      role: "全基因组关联分析。",
      repo: "https://github.com/nf-core/gwas",
      home: "https://nf-co.re/gwas",
      command: "nextflow run nf-core/gwas -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  proteome: [
    {
      name: "nf-core/quantms",
      kind: "Nextflow",
      role: "鸟枪蛋白质组的搜库和定量。",
      repo: "https://github.com/nf-core/quantms",
      home: "https://nf-co.re/quantms",
      command: "nextflow run nf-core/quantms -profile docker --input samplesheet.csv --database proteins.fasta --outdir results"
    },
    {
      name: "nf-core/diaproteomics",
      kind: "Nextflow",
      role: "DIA 蛋白质组的定量。",
      repo: "https://github.com/nf-core/diaproteomics",
      home: "https://nf-co.re/diaproteomics",
      command: "nextflow run nf-core/diaproteomics -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  metabolome: [
    {
      name: "nf-core/metaboigniter",
      kind: "Nextflow",
      role: "液相色谱质谱代谢组的峰检测和定量。",
      repo: "https://github.com/nf-core/metaboigniter",
      home: "https://nf-co.re/metaboigniter",
      command: "nextflow run nf-core/metaboigniter -profile docker --input samplesheet.csv --outdir results"
    }
  ],
  multiomics: [
    {
      name: "MOFA2",
      kind: "R",
      role: "对多组学矩阵做因子分解，找出跨组学的共同因子。",
      repo: "https://github.com/bioFAM/MOFA2",
      home: "https://biofam.github.io/MOFA2/",
      command: "library(MOFA2)\nm <- create_mofa(data)\nm <- prepare_mofa(m)\nm <- run_mofa(m)"
    },
    {
      name: "nf-core/differentialabundance",
      kind: "Nextflow",
      role: "计数矩阵的差异分析，可接在各组学定量之后。",
      repo: "https://github.com/nf-core/differentialabundance",
      home: "https://nf-co.re/differentialabundance",
      command: "nextflow run nf-core/differentialabundance -profile docker --input samplesheet.csv --outdir results"
    }
  ]
};
