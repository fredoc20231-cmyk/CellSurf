# Real public tutorial data only; fail closed if its exact source is unavailable.
library(jsonlite)
library(CellChat)
library(digest)
project <- "https://api.figshare.com/v2/projects/157272/articles"
articles <- list()
for(page in seq_len(100)) {
 batch <- fromJSON(paste0(project,"?page=",page,"&page_size=100"),simplifyVector=FALSE)
 if(!length(batch)) break
 articles <- c(articles,batch)
 if(length(batch)<100) break
 if(page==100) stop("Project pagination limit exceeded")
}
if(!length(articles)) stop("No public project articles returned")
if(anyDuplicated(vapply(articles,function(a) as.character(a$id),character(1)))) stop("Duplicate project article IDs")
matches <- list()
for(a in articles){
 info <- fromJSON(paste0("https://api.figshare.com/v2/articles/",a$id),simplifyVector=FALSE)
 for(f in info$files) {
  message("Public project article ",info$id,": ",f$name)
  if(identical(f$name,"data_humanSkin_CellChat.rda")) matches[[length(matches)+1]] <- list(file=f,article=info$id,doi=info$doi)
 }
}
if(length(matches)!=1) stop("Exact public tutorial file not uniquely resolved")
m <- matches[[1]]
if(!identical(as.character(m$article),"24470719")) stop("Unexpected tutorial article identity")
url <- m$file[["download_url"]]
if(!is.character(url)||length(url)!=1L||is.na(url)||!grepl("^https://",url)) stop("Missing or invalid Figshare download_url")
if(!is.numeric(m$file$size)||length(m$file$size)!=1L||m$file$size<=0) stop("Missing source file size")
options(timeout=600)
message("Retrieving article ",m$article,", file ",m$file$id,", bytes ",m$file$size)
download.file(url,"tutorial.rda",mode="wb",quiet=TRUE)
if(!identical(as.numeric(file.info("tutorial.rda")$size),as.numeric(m$file$size))) stop("Source size mismatch")
if(!is.character(m$file$computed_md5)||length(m$file$computed_md5)!=1L||!grepl("^[0-9a-fA-F]{32}$",m$file$computed_md5)||!identical(unname(tools::md5sum("tutorial.rda")),tolower(m$file$computed_md5))) stop("Source checksum not verified")
env <- new.env(parent=emptyenv())
load("tutorial.rda",envir=env)
if(!exists("data_humanSkin",envir=env,inherits=FALSE)) stop("Unexpected tutorial schema")
obj <- env$data_humanSkin; mat <- obj$data; meta <- obj$meta
if(!all(c("condition","labels")%in%names(meta))||!all(colnames(mat)%in%rownames(meta))) stop("Invalid tutorial metadata")
meta <- meta[colnames(mat),,drop=FALSE]
eligible <- which(meta$condition=="LS" & !is.na(meta$labels))
counts <- sort(table(meta$labels[eligible]),decreasing=TRUE)
groups <- names(counts[counts>=30])[1:2]
if(anyNA(groups)) stop("Insufficient tutorial group sizes")
set.seed(2026)
chosen <- unlist(lapply(groups,function(g) sample(eligible[meta$labels[eligible]==g],30)))
mat <- mat[,chosen,drop=FALSE]
mat <- mat[Matrix::rowSums(mat)>0,,drop=FALSE]
if(nrow(mat)>20000||anyDuplicated(rownames(mat))||prod(dim(mat))>2000000) stop("Tutorial subset exceeds adapter bounds")
mat <- as.matrix(mat)
write_json(list(species="human",minCells=10,genes=as.list(rownames(mat)),cells=as.list(sprintf("cell_%03d",seq_len(ncol(mat)))),groups=as.list(as.character(meta$labels[chosen])),expression=lapply(seq_len(nrow(mat)),function(i) as.list(mat[i,]))),"qualification-input.json",auto_unbox=TRUE,digits=NA)
write_json(list(project=project,article=m$article,doi=m$doi,sourceUrl=url,fileId=m$file$id,sourceBytes=m$file$size,sourceMd5=m$file$computed_md5,sourceSha256=digest(file="tutorial.rda",algo="sha256",serialize=FALSE),selection="LS, two largest groups with at least 30 cells, seeded 30/group, nonzero genes only",groups=groups,genes=nrow(mat),cells=ncol(mat)), "qualification-source.json",auto_unbox=TRUE,pretty=TRUE)
unlink("tutorial.rda")
