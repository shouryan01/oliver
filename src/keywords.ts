// src/keywords.ts — Curated keyword dictionaries for ATS analysis

export const TECH_SKILLS = new Set([
  // Languages
  "python","javascript","typescript","java","c++","c#","go","golang","rust","ruby","php",
  "swift","kotlin","scala","r","matlab","perl","bash","shell","powershell","sql","html",
  "css","sass","less","solidity","elixir","haskell","dart","lua","cobol",
  // Frontend
  "react","angular","vue","svelte","jquery","gatsby","remix","next.js","nextjs","nuxt",
  "astro","vite","webpack","babel","tailwind","bootstrap","material ui","shadcn","radix",
  // Backend
  "node.js","nodejs","express","fastapi","django","flask","fastify","spring","spring boot",
  "rails","laravel","nestjs","gin","echo","actix","phoenix","tornado","starlette",
  // Mobile
  "ios","android","react native","flutter","swiftui","jetpack compose","expo",
  // Databases
  "postgresql","postgres","mysql","mongodb","redis","elasticsearch","cassandra","dynamodb",
  "sqlite","oracle","sql server","neo4j","couchdb","firestore","supabase","clickhouse",
  "duckdb","pinecone","weaviate","cockroachdb","influxdb","planetscale",
  // Cloud
  "aws","azure","gcp","google cloud","amazon web services","ec2","s3","lambda","cloudfront",
  "rds","eks","ecs","fargate","sqs","sns","cloudwatch","iam","vpc","cloudformation",
  "azure devops","azure functions","cloud run","app engine","cloud functions","bigquery",
  "gke","vercel","netlify","heroku","digitalocean",
  // DevOps
  "docker","kubernetes","k8s","helm","terraform","ansible","puppet","chef","jenkins",
  "github actions","gitlab ci","circleci","argocd","flux","istio","nginx","traefik",
  "haproxy","prometheus","grafana","datadog","splunk","elk stack","opentelemetry","cloudflare",
  // AI/ML
  "machine learning","deep learning","neural networks","tensorflow","pytorch","keras",
  "scikit-learn","pandas","numpy","scipy","nlp","natural language processing",
  "computer vision","llm","generative ai","openai","langchain","hugging face",
  "transformers","bert","gpt","rag","embeddings","fine-tuning","reinforcement learning",
  "xgboost","lightgbm","mlflow","sagemaker","vertex ai",
  // Data Engineering
  "spark","kafka","airflow","dbt","snowflake","redshift","databricks","tableau",
  "power bi","looker","hadoop","hive","flink","fivetran","airbyte","prefect","dagster",
  // Security
  "cybersecurity","oauth","oauth2","jwt","ssl","tls","encryption","soc 2","gdpr",
  "penetration testing","zero trust","rbac","secrets management",
  // Architecture
  "microservices","rest api","restful","grpc","websockets","event-driven","serverless",
  "ci/cd","devsecops","sre","distributed systems","cqrs","event sourcing",
  // Tools
  "git","github","gitlab","bitbucket","jira","confluence","figma","postman",
  "swagger","openapi","linux","unix","vscode","intellij",
]);

export const SOFT_SKILLS = new Set([
  "leadership","communication","collaboration","teamwork","problem-solving","problem solving",
  "critical thinking","analytical","creativity","innovation","adaptability","flexibility",
  "time management","project management","stakeholder management","cross-functional",
  "mentorship","mentoring","coaching","presentation","decision-making","strategic thinking",
  "attention to detail","organizational","self-motivated","proactive","detail-oriented",
  "deadline-driven","customer-focused","data-driven","results-oriented","client-facing",
  "interpersonal","written communication","verbal communication","negotiation",
  "conflict resolution","empathy","emotional intelligence","initiative","accountability",
  "ownership","transparency","integrity","continuous learning","growth mindset",
  "resilience","multitasking","prioritization","inclusive",
]);

export const ACTION_VERBS = new Set([
  "developed","designed","implemented","architected","built","created","led","managed",
  "optimized","improved","increased","reduced","delivered","deployed","automated",
  "integrated","migrated","scaled","maintained","debugged","tested","documented",
  "analyzed","evaluated","researched","collaborated","mentored","trained","presented",
  "launched","shipped","refactored","established","spearheaded","pioneered","drove",
  "executed","owned","streamlined","accelerated","enhanced","transformed","consolidated",
  "standardized","facilitated","coordinated","planned","negotiated","secured","generated",
  "saved","resolved","monitored","configured","provisioned","orchestrated","containerized",
  "modernized","productized","advised","consulted","audited","allocated","forecasted",
]);

export const INDUSTRY_TERMS = new Set([
  "saas","b2b","b2c","api","sdk","mvp","kpi","okr","roi","sla","slo","uptime",
  "latency","throughput","scalability","reliability","availability","performance",
  "observability","monitoring","logging","tracing","full-stack","fullstack","backend",
  "frontend","platform","infrastructure","cloud-native","open source","enterprise",
  "roadmap","sprint","velocity","code review","pull request","technical debt",
  "system design","high availability","fault tolerance","load balancing","caching","cdn",
  "api gateway","service mesh","feature flag","a/b testing","on-call",
  "incident response","postmortem","platform engineering","developer experience",
  "backward compatible","blue-green deployment","canary deployment",
]);

export const STOP_WORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with","by","from",
  "up","about","into","through","during","before","after","above","below","is","are",
  "was","were","be","been","being","have","has","had","do","does","did","will","would",
  "could","should","may","might","shall","can","i","me","my","we","our","you","your",
  "he","she","it","they","them","their","this","that","these","those","not","no","nor",
  "so","yet","as","if","while","than","such","more","most","some","any","all","each",
  "every","few","many","much","other","same","own","which","who","when","where","why",
  "how","what","very","just","well","also","here","there","then","too","only","quite",
  "even","back","way","take","made","make","like","time","see","know","think","come",
  "experience","preferred","required","strong","ideal","candidate","candidates","applicant",
  "position","role","join","team","looking","seek","seeking","opportunity","work","working",
  "including","using","use","used","ability","knowledge","years","year","plus","minimum",
  "maximum","least","familiarity","familiar","understanding","proven","demonstrated",
  "passionate","excited","help","ensure","support","company","business","new","get","give",
  "good","great","excellent","outstanding","responsible","responsibilities","requirements",
  "qualifications","must","nice","job","apply","application","hire","person","people",
]);

// Multi-word phrases to detect as single keyword units
export const TECH_BIGRAMS = [
  "machine learning","deep learning","natural language processing","computer vision",
  "data science","data engineering","data analytics","data visualization",
  "business intelligence","cloud computing","cloud native","cloud infrastructure",
  "distributed systems","high availability","fault tolerance","load balancing",
  "software engineering","software development","full stack","front end","back end",
  "api design","api development","system design","technical debt","code review",
  "continuous integration","continuous deployment","continuous delivery","site reliability",
  "reliability engineering","platform engineering","developer experience",
  "spring boot","next.js","react native","github actions","google cloud",
  "amazon web services","power bi","azure devops","open source","real time",
  "large scale","event driven","domain driven","test driven","behavior driven",
  "object oriented","functional programming","zero trust","secrets management",
  "feature flag","a/b testing","incident response","blue-green deployment",
];
