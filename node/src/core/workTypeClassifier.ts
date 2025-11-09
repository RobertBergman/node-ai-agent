/**
 * Work Type Classification System
 * 
 * Analyzes user requests to understand what type of work they want to accomplish
 * and provides context for generating appropriate instructions and responses.
 */

export enum WorkType {
  CODE_REVIEW = 'code_review',
  DEBUGGING = 'debugging', 
  FILE_OPERATIONS = 'file_operations',
  RESEARCH = 'research',
  SYSTEM_CHECK = 'system_check',
  FEATURE_DEVELOPMENT = 'feature_development',
  ARCHITECTURE = 'architecture',
  DOCUMENTATION = 'documentation',
  OPTIMIZATION = 'optimization',
  TESTING = 'testing',
  GENERAL = 'general'
}

export enum ComplexityLevel {
  SIMPLE = 'simple',
  MODERATE = 'moderate', 
  COMPLEX = 'complex',
  MULTI_PHASE = 'multi_phase'
}

export interface WorkTypeAnalysis {
  primaryType: WorkType;
  secondaryTypes: WorkType[];
  confidence: number;
  complexity: ComplexityLevel;
  requiresContext: boolean;
  requiredTools: string[];
  estimatedTime: 'quick' | 'moderate' | 'long';
  suggestedApproach: string;
}

/**
 * Sophisticated work type classification with pattern matching and context awareness
 */
export class WorkTypeClassifier {
  
  // Comprehensive patterns for work type detection
  private static readonly WORK_TYPE_PATTERNS = {
    [WorkType.CODE_REVIEW]: {
      keywords: ['review', 'check', 'analyze', 'examine', 'read', 'assess'],
      phrases: [
        /review\s+code/i, /code\s+review/i, /check\s+code/i, 
        /analyze\s+code/i, /examine\s+code/i, /assess\s+code/i,
        /look\s+at\s+this\s+code/i, /review\s+this/i
      ],
      context: ['file extension: .ts', 'file extension: .js', 'function', 'class', 'component']
    },
    
    [WorkType.DEBUGGING]: {
      keywords: ['debug', 'fix', 'error', 'broken', 'issue', 'problem', 'troubleshoot'],
      phrases: [
        /debug/i, /fix\s+error/i, /broken/i, /not\s+working/i,
        /troubleshoot/i, /issue/i, /problem/i, /error/i
      ],
      context: ['error message', 'stack trace', 'debugging', 'broken functionality']
    },
    
    [WorkType.FILE_OPERATIONS]: {
      keywords: ['read', 'write', 'edit', 'create', 'copy', 'move', 'delete', 'list'],
      phrases: [
        /read\s+file/i, /write\s+file/i, /edit\s+file/i, 
        /create\s+file/i, /list\s+files/i, /show\s+files/i
      ],
      context: ['file path', 'file operations', 'file content']
    },
    
    [WorkType.RESEARCH]: {
      keywords: ['research', 'find', 'information', 'learn', 'understand', 'explain'],
      phrases: [
        /research/i, /find\s+information/i, /what\s+is/i, /how\s+to/i,
        /explain/i, /learn\s+about/i, /tell\s+me\s+about/i
      ],
      context: ['documentation', 'api', 'library', 'concept']
    },
    
    [WorkType.SYSTEM_CHECK]: {
      keywords: ['ping', 'test', 'check', 'status', 'connectivity', 'diagnose'],
      phrases: [
        /ping/i, /check\s+status/i, /test\s+connectivity/i,
        /diagnose/i, /verify/i, /validate/i
      ],
      context: ['network', 'service', 'connection', 'system status']
    },
    
    [WorkType.FEATURE_DEVELOPMENT]: {
      keywords: ['add', 'implement', 'build', 'create', 'develop', 'feature'],
      phrases: [
        /add\s+feature/i, /implement/i, /build/i, /create/i,
        /develop/i, /add\s+functionality/i, /new\s+feature/i
      ],
      context: ['feature', 'functionality', 'implementation', 'development']
    },
    
    [WorkType.ARCHITECTURE]: {
      keywords: ['architecture', 'design', 'pattern', 'structure', 'organization'],
      phrases: [
        /architecture/i, /design\s+pattern/i, /structure/i,
        /organization/i, /refactor/i, /restructure/i
      ],
      context: ['design pattern', 'architecture', 'code structure']
    },
    
    [WorkType.DOCUMENTATION]: {
      keywords: ['document', 'docs', 'readme', 'comment', 'explain'],
      phrases: [
        /document/i, /create\s+readme/i, /add\s+comments/i,
        /document\s+this/i, /explain\s+how/i
      ],
      context: ['documentation', 'readme', 'comments', 'explanation']
    },
    
    [WorkType.OPTIMIZATION]: {
      keywords: ['optimize', 'performance', 'improve', 'faster', 'efficient'],
      phrases: [
        /optimize/i, /improve\s+performance/i, /make\s+faster/i,
        /more\s+efficient/i, /performance/i
      ],
      context: ['performance', 'optimization', 'efficiency']
    },
    
    [WorkType.TESTING]: {
      keywords: ['test', 'testing', 'unit', 'integration', 'spec', 'verify'],
      phrases: [
        /test/i, /testing/i, /unit\s+test/i, /integration\s+test/i,
        /write\s+test/i, /verify/i
      ],
      context: ['test', 'testing', 'verification']
    }
  };

  /**
   * Analyze a user request to determine work type and characteristics
   */
  static analyzeRequest(
    request: string, 
    context?: {
      files?: string[];
      previousMessages?: string[];
      projectType?: string;
    }
  ): WorkTypeAnalysis {
    const lowerRequest = request.toLowerCase();
    
    // Score each work type
    const typeScores = this.scoreWorkTypes(lowerRequest, context);
    
    // Get primary and secondary types
    const sortedTypes = Object.entries(typeScores)
      .sort(([,a], [,b]) => b.score - a.score)
      .filter(([, result]) => result.score > 0);

    const primaryType = sortedTypes.length > 0 
      ? sortedTypes[0][0] as WorkType 
      : WorkType.GENERAL;
    
    const secondaryTypes = sortedTypes
      .slice(1, 3)
      .map(([type]) => type as WorkType);

    // Determine complexity
    const complexity = this.determineComplexity(lowerRequest, sortedTypes.length, context);
    
    // Determine if context is required
    const requiresContext = this.requiresContext(primaryType, complexity, context);
    
    // Get required tools
    const requiredTools = this.getRequiredTools(primaryType, context);
    
    // Estimate time
    const estimatedTime = this.estimateTime(complexity, primaryType);
    
    // Suggest approach
    const suggestedApproach = this.suggestApproach(primaryType, complexity);

    return {
      primaryType,
      secondaryTypes,
      confidence: sortedTypes.length > 0 ? sortedTypes[0][1].score / 3 : 0.1,
      complexity,
      requiresContext,
      requiredTools,
      estimatedTime,
      suggestedApproach
    };
  }

  /**
   * Score work types based on request content
   */
  private static scoreWorkTypes(
    request: string, 
    context?: { files?: string[], projectType?: string }
  ): Record<WorkType, { score: number; matches: string[] }> {
    const scores: Record<WorkType, { score: number; matches: string[] }> = {} as any;
    
    // Initialize all work types
    Object.values(WorkType).forEach(type => {
      scores[type] = { score: 0, matches: [] };
    });

    // Score based on patterns
    for (const [workType, config] of Object.entries(this.WORK_TYPE_PATTERNS)) {
      // Check keyword matches
      config.keywords.forEach(keyword => {
        if (request.includes(keyword)) {
          scores[workType as WorkType].score += 0.5;
          scores[workType as WorkType].matches.push(keyword);
        }
      });

      // Check phrase patterns
      config.phrases.forEach(phrase => {
        if (phrase.test(request)) {
          scores[workType as WorkType].score += 1.5;
          scores[workType as WorkType].matches.push(phrase.source);
        }
      });
    }

    // Boost scores based on context
    if (context?.files) {
      this.boostScoresByContext(scores, context.files);
    }

    if (context?.projectType) {
      this.boostScoresByProjectType(scores, context.projectType);
    }

    return scores;
  }

  /**
   * Boost work type scores based on file context
   */
  private static boostScoresByContext(
    scores: Record<WorkType, { score: number; matches: string[] }>,
    files: string[]
  ): void {
    const hasCodeFiles = files.some(f => 
      f.endsWith('.ts') || f.endsWith('.js') || f.endsWith('.py')
    );
    const hasConfigFiles = files.some(f => 
      f.includes('config') || f.endsWith('.json') || f.endsWith('.yaml')
    );
    const hasTestFiles = files.some(f => f.includes('test') || f.includes('spec'));

    if (hasCodeFiles) {
      scores[WorkType.CODE_REVIEW].score += 1;
      scores[WorkType.DEBUGGING].score += 0.5;
      scores[WorkType.FEATURE_DEVELOPMENT].score += 0.5;
    }

    if (hasConfigFiles) {
      scores[WorkType.ARCHITECTURE].score += 0.5;
      scores[WorkType.SYSTEM_CHECK].score += 0.5;
    }

    if (hasTestFiles) {
      scores[WorkType.TESTING].score += 1;
      scores[WorkType.OPTIMIZATION].score += 0.3;
    }
  }

  /**
   * Boost scores based on project type
   */
  private static boostScoresByProjectType(
    scores: Record<WorkType, { score: number; matches: string[] }>,
    projectType: string
  ): void {
    const projectLower = projectType.toLowerCase();
    
    if (projectLower.includes('web') || projectLower.includes('frontend')) {
      scores[WorkType.CODE_REVIEW].score += 0.5;
      scores[WorkType.FEATURE_DEVELOPMENT].score += 0.5;
    }
    
    if (projectLower.includes('api') || projectLower.includes('backend')) {
      scores[WorkType.ARCHITECTURE].score += 0.5;
      scores[WorkType.TESTING].score += 0.5;
    }
  }

  /**
   * Determine complexity level
   */
  private static determineComplexity(
    request: string, 
    matchedTypesCount: number,
    context?: { files?: string[] }
  ): ComplexityLevel {
    // High complexity indicators
    const highComplexityIndicators = [
      /complex/i, /advanced/i, /comprehensive/i,
      /architecture/i, /design\s+pattern/i, /refactor/i,
      /optimize/i, /performance/i, /scalable/i
    ];

    const mediumComplexityIndicators = [
      /multi[-\s]?step/i, /detailed\s+analysis/i,
      /complete/i, /thorough/i, /comprehensive/i
    ];

    // Check for multi-phase indicators
    const multiPhaseIndicators = [
      /phase\s+\d+/i, /step\s+\d+/i, /stage\s+\d+/i,
      /then\s+after/i, /first.*then.*next/i
    ];

    const hasHighComplexity = highComplexityIndicators.some(pattern => pattern.test(request));
    const hasMediumComplexity = mediumComplexityIndicators.some(pattern => pattern.test(request));
    const hasMultiPhase = multiPhaseIndicators.some(pattern => pattern.test(request));
    
    // Consider context for complexity
    const fileCount = context?.files?.length || 0;
    const hasMultipleFiles = fileCount > 3;
    
    if (hasMultiPhase || hasMultipleFiles) {
      return ComplexityLevel.MULTI_PHASE;
    }
    
    if (hasHighComplexity || matchedTypesCount > 2) {
      return ComplexityLevel.COMPLEX;
    }
    
    if (hasMediumComplexity || matchedTypesCount > 1) {
      return ComplexityLevel.MODERATE;
    }
    
    return ComplexityLevel.SIMPLE;
  }

  /**
   * Determine if context is required
   */
  private static requiresContext(
    workType: WorkType,
    complexity: ComplexityLevel,
    context?: { files?: string[] }
  ): boolean {
    // Context requiring work types
    const contextRequiredTypes = [
      WorkType.CODE_REVIEW,
      WorkType.DEBUGGING,
      WorkType.FEATURE_DEVELOPMENT,
      WorkType.ARCHITECTURE
    ];

    const hasFiles = !!(context?.files && context.files.length > 0);

    return contextRequiredTypes.includes(workType) ||
           complexity === ComplexityLevel.COMPLEX ||
           complexity === ComplexityLevel.MULTI_PHASE ||
           (hasFiles && (workType === WorkType.GENERAL));
  }

  /**
   * Get required tools for work type
   */
  private static getRequiredTools(
    workType: WorkType,
    context?: { files?: string[] }
  ): string[] {
    const baseTools: Record<WorkType, string[]> = {
      [WorkType.CODE_REVIEW]: ['read_file', 'list_files', 'search'],
      [WorkType.DEBUGGING]: ['read_file', 'ping', 'list_files', 'search'],
      [WorkType.FILE_OPERATIONS]: ['read_file', 'write_file', 'list_files', 'copy_file', 'edit_file'],
      [WorkType.RESEARCH]: ['search', 'read_file'],
      [WorkType.SYSTEM_CHECK]: ['ping', 'list_files'],
      [WorkType.FEATURE_DEVELOPMENT]: ['read_file', 'write_file', 'edit_file', 'list_files'],
      [WorkType.ARCHITECTURE]: ['read_file', 'list_files', 'search'],
      [WorkType.DOCUMENTATION]: ['read_file', 'write_file', 'list_files'],
      [WorkType.OPTIMIZATION]: ['read_file', 'list_files', 'search'],
      [WorkType.TESTING]: ['read_file', 'write_file', 'list_files'],
      [WorkType.GENERAL]: ['ping', 'list_files']
    };

    let tools = baseTools[workType] || baseTools[WorkType.GENERAL];

    // Add tools based on file context
    if (context?.files) {
      const hasTypeScript = context.files.some(f => f.endsWith('.ts'));
      const hasJavaScript = context.files.some(f => f.endsWith('.js'));
      const hasPython = context.files.some(f => f.endsWith('.py'));
      
      if (hasTypeScript || hasJavaScript) {
        tools = [...tools, 'read_file', 'edit_file', 'write_file'];
      }
      if (hasPython) {
        tools = [...tools, 'read_file', 'edit_file', 'write_file'];
      }
    }

    return [...new Set(tools)]; // Remove duplicates
  }

  /**
   * Estimate time required
   */
  private static estimateTime(
    complexity: ComplexityLevel,
    workType: WorkType
  ): 'quick' | 'moderate' | 'long' {
    const timeMap: Record<ComplexityLevel, 'quick' | 'moderate' | 'long'> = {
      [ComplexityLevel.SIMPLE]: 'quick',
      [ComplexityLevel.MODERATE]: 'moderate',
      [ComplexityLevel.COMPLEX]: 'long',
      [ComplexityLevel.MULTI_PHASE]: 'long'
    };

    // Adjust based on work type
    const baseTime = timeMap[complexity];
    
    if (workType === WorkType.RESEARCH && baseTime === 'quick') {
      return 'moderate';
    }
    
    if (workType === WorkType.FILE_OPERATIONS && baseTime === 'long') {
      return 'moderate';
    }
    
    return baseTime;
  }

  /**
   * Suggest approach for work type
   */
  private static suggestApproach(
    workType: WorkType,
    complexity: ComplexityLevel
  ): string {
    const approachMap: Record<WorkType, string> = {
      [WorkType.CODE_REVIEW]: 'Conduct systematic review focusing on code quality, security, and best practices',
      [WorkType.DEBUGGING]: 'Start with error identification, then systematic problem isolation and testing',
      [WorkType.FILE_OPERATIONS]: 'Verify file existence, proceed with operation, validate results',
      [WorkType.RESEARCH]: 'Gather information from reliable sources, provide comprehensive explanation',
      [WorkType.SYSTEM_CHECK]: 'Check connectivity and status, provide diagnostic information',
      [WorkType.FEATURE_DEVELOPMENT]: 'Understand requirements, design solution, implement incrementally',
      [WorkType.ARCHITECTURE]: 'Analyze current structure, design improvements, propose refactoring',
      [WorkType.DOCUMENTATION]: 'Review existing code, create clear explanations and examples',
      [WorkType.OPTIMIZATION]: 'Profile performance, identify bottlenecks, implement improvements',
      [WorkType.TESTING]: 'Design test cases, implement tests, validate coverage',
      [WorkType.GENERAL]: 'Provide helpful assistance based on specific requirements'
    };

    let approach = approachMap[workType];
    
    // Adjust for complexity
    if (complexity === ComplexityLevel.COMPLEX) {
      approach += '. Consider breaking into smaller components for better manageability.';
    } else if (complexity === ComplexityLevel.MULTI_PHASE) {
      approach += '. Plan multiple phases with clear milestones and dependencies.';
    }
    
    return approach;
  }
}