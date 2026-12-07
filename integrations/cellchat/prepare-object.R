# Trusted local files only: RDS objects are not accepted by the server.
args <- commandArgs(trailingOnly=TRUE)
if(length(args)!=5) stop("Usage: Rscript prepare-object.R TYPE FILE GROUP_COLUMN SPECIES OUTPUT.json")
type <- args[1]; source <- args[2]; group <- args[3]; species <- args[4]
if(!species %in% c("human","mouse")) stop("Unsupported species")
if(type=="seurat"){
 if(!requireNamespace("SeuratObject",quietly=TRUE)) stop("Install SeuratObject")
 obj <- readRDS(source)
 if(!inherits(obj,"Seurat")) stop("Expected Seurat object")
 mat <- SeuratObject::GetAssayData(obj,assay="RNA",layer="data")
 meta <- obj[[]]
}else if(type %in% c("sce","h5ad")){
 if(!requireNamespace("SingleCellExperiment",quietly=TRUE)) stop("Install SingleCellExperiment")
 if(type=="h5ad"){
  if(!requireNamespace("zellkonverter",quietly=TRUE)) stop("Install zellkonverter")
  obj <- zellkonverter::readH5AD(source)
 }else obj <- readRDS(source)
 if(!inherits(obj,"SingleCellExperiment")) stop("Expected SingleCellExperiment")
 if(!"logcounts" %in% SummarizedExperiment::assayNames(obj)) stop("Explicit normalized logcounts assay required; X/counts are not assumed normalized")
 mat <- SummarizedExperiment::assay(obj,"logcounts")
 meta <- as.data.frame(SummarizedExperiment::colData(obj))
}else stop("Unsupported type")
if(is.null(rownames(mat))||is.null(colnames(mat))||anyDuplicated(rownames(mat))||anyDuplicated(colnames(mat))) stop("Unique gene and cell names required")
if(!group %in% names(meta)||anyDuplicated(rownames(meta))||!setequal(colnames(mat),rownames(meta))) stop("Metadata does not align to matrix")
labels <- as.character(meta[colnames(mat),group])
if(anyNA(labels)||any(!nzchar(labels))||length(unique(labels))<2||length(unique(labels))>50||any(table(labels)<10)) stop("Require 2–50 groups, each with 10 or more cells")
if(nrow(mat)<2||nrow(mat)>20000||ncol(mat)<20||ncol(mat)>10000||prod(dim(mat))>2000000) stop("Matrix exceeds adapter bounds; explicitly subset upstream")
mat <- as.matrix(mat)
if(any(!is.finite(mat))||any(mat<0)||max(mat)==0) stop("Invalid normalized expression")
# Do not export original cell identifiers.
cells <- sprintf("cell_%06d",seq_len(ncol(mat)))
jsonlite::write_json(list(species=species,minCells=10,genes=as.list(rownames(mat)),cells=as.list(cells),groups=as.list(labels),expression=lapply(seq_len(nrow(mat)),function(i) as.list(mat[i,]))),args[5],auto_unbox=TRUE,digits=NA)
