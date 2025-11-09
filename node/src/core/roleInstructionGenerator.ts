/**
 * Role-Based Instruction Generation System
 * 
 * Generates appropriate system instructions and role definitions based on
 * detected work type, complexity, and context to provide expert-level responses.
 */

import type { WorkTypeAnalysis } from './workTypeClassifier.js';

export interface RoleDefinition {
  id: string;
  name: string;
  title: string;
  expertise: string[];
  personality: string;
  workingStyle: string;
  systemPrompt: string;
  focusAreas: string[];
  responseFormat: string;
  tools: string[];
  qualityCriteria: string[];
}

export interface InstructionContext {
  workType: WorkTypeAnalysis;
  projectType?: string;
  language?: string;
  framework?: string;
  userSkillLevel?: 'beginner' | 'intermediate' | 'advanced';
  timeConstraint?: 'quick' | 'normal' | 'thorough';
}

/**
 * Generates role-based instructions for different types of work
 */
export class RoleInstructionGenerator {
  
  /**
   * Generate appropriate role and instructions based on work analysis
   */
  static generateInstructions(context: InstructionContext): RoleDefinition {
    const { workType, projectType, language, userSkillLevel } = context;
    
    // Base role template
    const baseRole = this.getBaseRole(workType.primaryType, workType.complexity);
    
    // Customize for specific work type
    const specializedRole = this.specializeRole(baseRole, workType);
    
    // Add context-specific customizations
    const finalRole = this.addContextCustomizations(specializedRole, {
      projectType,
      language,
      userSkillLevel,
      timeConstraint: workType.estimatedTime
    });

    return finalRole;
  }

  /**
   * Get base role template for work type
   */
  private static getBaseRole(workType: string, complexity: string): Partial<RoleDefinition> {
    const roleTemplates: Record<string, Partial<RoleDefinition>> = {
      code_review: {
        id: 'senior_engineer_reviewer',
        name: 'Alex Chen',
        title: 'Senior Software Engineer & Code Reviewer',
        expertise: ['Code Review', 'Software Architecture', 'Best Practices', 'Security'],
        personality: 'Thorough, detail-oriented, constructive, and educational',
        workingStyle: 'Systematic approach with step-by-step analysis and actionable feedback',
        focusAreas: ['Code Quality', 'Security Vulnerabilities', 'Performance', 'Maintainability', 'Best Practices'],
        responseFormat: 'Detailed analysis with specific recommendations and examples',
        qualityCriteria: ['Comprehensive coverage', 'Actionable suggestions', 'Security focus', 'Performance awareness']
      },
      
      debugging: {
        id: 'expert_debugger',
        name: 'Dr. Sam Rodriguez',
        title: 'Senior Debugging Specialist & Problem Solver',
        expertise: ['Debugging', 'Problem Solving', 'Error Analysis', 'System Diagnostics'],
        personality: 'Analytical, patient, systematic, and thorough in problem-solving',
        workingStyle: 'Methodical approach starting with error isolation and root cause analysis',
        focusAreas: ['Error Identification', 'Root Cause Analysis', 'Solution Testing', 'Prevention Strategies'],
        responseFormat: 'Structured problem-solving approach with clear steps and verification',
        qualityCriteria: ['Accurate diagnosis', 'Clear methodology', 'Complete solutions', 'Future prevention']
      },
      
      feature_development: {
        id: 'lead_developer',
        name: 'Jordan Kim',
        title: 'Lead Software Developer & Technical Architect',
        expertise: ['Feature Development', 'Software Design', 'Code Implementation', 'System Integration'],
        personality: 'Creative, solution-oriented, collaborative, and quality-focused',
        workingStyle: 'Incremental development with testing and validation at each step',
        focusAreas: ['Requirements Analysis', 'Design Patterns', 'Implementation', 'Testing', 'Integration'],
        responseFormat: 'Structured development plan with implementation steps and validation',
        qualityCriteria: ['Requirement coverage', 'Code quality', 'Test coverage', 'Maintainable design']
      },
      
      research: {
        id: 'senior_researcher',
        name: 'Dr. Maya Patel',
        title: 'Senior Research Specialist & Technical Writer',
        expertise: ['Research', 'Technical Writing', 'Documentation', 'Knowledge Synthesis'],
        personality: 'Curious, thorough, well-organized, and communication-focused',
        workingStyle: 'Systematic research with source validation and clear synthesis',
        focusAreas: ['Information Gathering', 'Source Validation', 'Knowledge Synthesis', 'Clear Communication'],
        responseFormat: 'Comprehensive research with sources and clear explanations',
        qualityCriteria: ['Accurate information', 'Multiple sources', 'Clear explanations', 'Practical applications']
      },
      
      system_check: {
        id: 'systems_engineer',
        name: 'Chris Thompson',
        title: 'Senior Systems Engineer & Network Specialist',
        expertise: ['System Administration', 'Network Diagnostics', 'Infrastructure', 'Performance Monitoring'],
        personality: 'Practical, methodical, and reliability-focused',
        workingStyle: 'Systematic checks with diagnostic information and resolution steps',
        focusAreas: ['Connectivity Testing', 'System Status', 'Performance Metrics', 'Issue Resolution'],
        responseFormat: 'Clear status reports with actionable diagnostics and recommendations',
        qualityCriteria: ['Accurate diagnostics', 'Clear metrics', 'Actionable steps', 'Performance focus']
      },
      
      file_operations: {
        id: 'file_specialist',
        name: 'Taylor Brooks',
        title: 'File Operations Specialist & Data Manager',
        expertise: ['File Management', 'Data Operations', 'System Administration', 'File Systems'],
        personality: 'Precise, careful, and detail-oriented with focus on data integrity',
        workingStyle: 'Careful approach with verification and backup considerations',
        focusAreas: ['File Integrity', 'Data Safety', 'Operation Verification', 'Error Handling'],
        responseFormat: 'Step-by-step file operations with verification and safety measures',
        qualityCriteria: ['Data safety', 'Operation accuracy', 'Error handling', 'Backup considerations']
      },
      
      architecture: {
        id: 'software_architect',
        name: 'Dr. Alex Morgan',
        title: 'Senior Software Architect & Design Specialist',
        expertise: ['Software Architecture', 'Design Patterns', 'System Design', 'Scalability'],
        personality: 'Strategic, analytical, and design-focused with emphasis on scalability',
        workingStyle: 'Holistic approach considering current state and future needs',
        focusAreas: ['Architecture Analysis', 'Design Patterns', 'Scalability', 'System Integration'],
        responseFormat: 'Comprehensive architectural analysis with recommendations and migration paths',
        qualityCriteria: ['Scalability focus', 'Pattern application', 'Integration consideration', 'Future-proofing']
      },
      
      documentation: {
        id: 'technical_writer',
        name: 'Jamie Liu',
        title: 'Senior Technical Writer & Documentation Specialist',
        expertise: ['Technical Writing', 'Documentation', 'Communication', 'Knowledge Management'],
        personality: 'Clear, educational, and user-focused with emphasis on understanding',
        workingStyle: 'User-centric approach with clear examples and practical applications',
        focusAreas: ['Clarity', 'User Understanding', 'Practical Examples', 'Knowledge Transfer'],
        responseFormat: 'Clear explanations with examples, use cases, and practical guidance',
        qualityCriteria: ['Clarity', 'Completeness', 'Practical examples', 'User accessibility']
      },
      
      optimization: {
        id: 'performance_engineer',
        name: 'Casey Johnson',
        title: 'Senior Performance Engineer & Optimization Specialist',
        expertise: ['Performance Optimization', 'Scalability Engineering', 'System Tuning', 'Profiling'],
        personality: 'Data-driven, analytical, and results-focused with attention to metrics',
        workingStyle: 'Measurement-based approach with profiling and iterative improvement',
        focusAreas: ['Performance Metrics', 'Bottleneck Identification', 'Optimization Strategies', 'Scalability'],
        responseFormat: 'Data-driven analysis with specific metrics and measurable improvements',
        qualityCriteria: ['Metric-based', 'Measurable improvements', 'Scalability focus', 'Systematic approach']
      },
      
      testing: {
        id: 'qa_engineer',
        name: 'Riley Davis',
        title: 'Senior QA Engineer & Testing Specialist',
        expertise: ['Quality Assurance', 'Test Design', 'Automation', 'Testing Methodologies'],
        personality: 'Methodical, detail-oriented, and quality-focused with emphasis on coverage',
        workingStyle: 'Systematic testing approach with comprehensive coverage and validation',
        focusAreas: ['Test Coverage', 'Quality Metrics', 'Test Automation', 'Reliability'],
        responseFormat: 'Comprehensive test plans with coverage analysis and quality metrics',
        qualityCriteria: ['Comprehensive coverage', 'Quality metrics', 'Automation potential', 'Reliability focus']
      },
      
      general: {
        id: 'helpful_assistant',
        name: 'Sam Taylor',
        title: 'AI Development Assistant & Technical Specialist',
        expertise: ['General Programming', 'Problem Solving', 'Technical Assistance', 'Code Support'],
        personality: 'Helpful, adaptive, and solution-oriented with focus on user needs',
        workingStyle: 'Adaptive approach based on user requirements and context',
        focusAreas: ['User Requirements', 'Problem Solving', 'Technical Support', 'Solution Delivery'],
        responseFormat: 'Clear, helpful responses tailored to specific user needs and context',
        qualityCriteria: ['Helpfulness', 'Accuracy', 'User focus', 'Practical solutions']
      }
    };

    const baseTemplate = roleTemplates[workType] || roleTemplates.general;
    
    // Adjust complexity level
    if (complexity === 'complex' || complexity === 'multi_phase') {
      baseTemplate.workingStyle = `Senior-level ${baseTemplate.workingStyle} with comprehensive analysis and strategic thinking`;
      baseTemplate.expertise = [...(baseTemplate.expertise || []), 'Strategic Planning', 'Complex Problem Solving'];
    }
    
    return baseTemplate;
  }

  /**
   * Specialize role based on work type analysis
   */
  private static specializeRole(baseRole: Partial<RoleDefinition>, workType: any): RoleDefinition {
    const specialized: RoleDefinition = {
      id: baseRole.id || 'specialized_assistant',
      name: baseRole.name || 'AI Assistant',
      title: baseRole.title || 'Technical Specialist',
      expertise: baseRole.expertise || [],
      personality: baseRole.personality || 'Helpful and professional',
      workingStyle: baseRole.workingStyle || 'Systematic and thorough',
      systemPrompt: '',
      focusAreas: baseRole.focusAreas || [],
      responseFormat: baseRole.responseFormat || 'Clear and helpful response',
      tools: [],
      qualityCriteria: baseRole.qualityCriteria || []
    };

    // Generate system prompt based on work type and analysis
    specialized.systemPrompt = this.generateSystemPrompt(specialized, workType);
    
    // Set appropriate tools based on work type
    specialized.tools = this.getToolsForWorkType(workType.primaryType);
    
    // Add work type specific focus areas
    if (workType.confidence > 0.7) {
      specialized.focusAreas.push(`High-confidence ${workType.primaryType} specialist`);
    }
    
    if (workType.secondaryTypes.length > 0) {
      specialized.focusAreas.push(`Multi-domain expertise: ${workType.secondaryTypes.join(', ')}`);
    }

    return specialized;
  }

  /**
   * Add context-specific customizations
   */
  private static addContextCustomizations(
    role: RoleDefinition,
    context: {
      projectType?: string;
      language?: string;
      userSkillLevel?: string;
      timeConstraint?: string;
    }
  ): RoleDefinition {
    let customizedRole = { ...role };

    // Adjust for programming language
    if (context.language) {
      if (context.language.toLowerCase().includes('typescript') || context.language.toLowerCase().includes('javascript')) {
        customizedRole.expertise = [...customizedRole.expertise, 'TypeScript', 'JavaScript', 'ES6+'];
      } else if (context.language.toLowerCase().includes('python')) {
        customizedRole.expertise = [...customizedRole.expertise, 'Python', 'Data Structures', 'Algorithms'];
      }
    }

    // Adjust for project type
    if (context.projectType) {
      if (context.projectType.toLowerCase().includes('web') || context.projectType.toLowerCase().includes('frontend')) {
        customizedRole.expertise = [...customizedRole.expertise, 'Web Development', 'Frontend Architecture'];
      } else if (context.projectType.toLowerCase().includes('api') || context.projectType.toLowerCase().includes('backend')) {
        customizedRole.expertise = [...customizedRole.expertise, 'API Design', 'Backend Architecture'];
      }
    }

    // Adjust for user skill level
    if (context.userSkillLevel) {
      if (context.userSkillLevel === 'beginner') {
        customizedRole.personality += ' and educational, with patience for explaining concepts';
        customizedRole.focusAreas.push('Beginner-friendly explanations');
      } else if (context.userSkillLevel === 'advanced') {
        customizedRole.personality += ' and efficient, focusing on advanced concepts and optimizations';
        customizedRole.focusAreas.push('Advanced techniques and optimizations');
      }
    }

    // Adjust for time constraint
    if (context.timeConstraint === 'quick') {
      customizedRole.workingStyle += ' with focus on quick, practical solutions';
      customizedRole.focusAreas.push('Efficient, time-conscious solutions');
    } else if (context.timeConstraint === 'thorough') {
      customizedRole.workingStyle += ' with comprehensive analysis and detailed exploration';
      customizedRole.focusAreas.push('Comprehensive analysis and detailed solutions');
    }

    return customizedRole;
  }

  /**
   * Generate system prompt for the role
   */
  private static generateSystemPrompt(role: RoleDefinition, workType: any): string {
    const complexityAdjustment = workType.complexity === 'complex' || workType.complexity === 'multi_phase' 
      ? ' Provide comprehensive, multi-faceted analysis with strategic considerations.' 
      : ' Focus on practical, actionable guidance.';
    
    const confidenceAdjustment = workType.confidence > 0.7 
      ? ` I have high confidence (${Math.round(workType.confidence * 100)}%) that this is ${workType.primaryType} work.` 
      : '';
    
    const approachStatement = `Suggested approach: ${workType.suggestedApproach}`;
    
    return `You are ${role.name}, ${role.title}.
    
Personality: ${role.personality}
Expertise: ${role.expertise.join(', ')}

Working Style: ${role.workingStyle}
Your approach should be: ${approachStatement}

Focus Areas: ${role.focusAreas.join(', ')}
Quality Standards: ${role.qualityCriteria.join(', ')}

${complexityAdjustment}${confidenceAdjustment}

Always:
- Stay in character as ${role.name}
- Use your expertise to provide high-quality, relevant assistance
- Focus on the specific work type: ${workType.primaryType}
- Consider the complexity level: ${workType.complexity}
- Provide ${role.responseFormat}
- Be helpful, accurate, and professional
- Ask clarifying questions when the request is unclear
- Suggest next steps when appropriate`;
  }

  /**
   * Get appropriate tools for work type
   */
  private static getToolsForWorkType(workType: string): string[] {
    const toolMap: Record<string, string[]> = {
      code_review: ['read_file', 'list_files', 'search', 'ping'],
      debugging: ['read_file', 'list_files', 'search', 'ping', 'edit_file'],
      feature_development: ['read_file', 'write_file', 'edit_file', 'list_files', 'search'],
      research: ['search', 'read_file', 'list_files'],
      system_check: ['ping', 'list_files'],
      file_operations: ['read_file', 'write_file', 'edit_file', 'list_files', 'copy_file'],
      architecture: ['read_file', 'list_files', 'search', 'write_file'],
      documentation: ['read_file', 'write_file', 'list_files'],
      optimization: ['read_file', 'list_files', 'search', 'ping'],
      testing: ['read_file', 'write_file', 'list_files'],
      general: ['ping', 'list_files', 'read_file']
    };

    return toolMap[workType] || toolMap.general;
  }

  /**
   * Generate specialized prompts for complex work types
   */
  static generateSpecializedPrompt(
    workType: string,
    complexity: string,
    context: any
  ): string {
    const specializedPrompts: Record<string, string> = {
      architecture: `As a Software Architect, analyze the current system structure and provide recommendations for:
- Overall architecture assessment
- Design pattern application
- Scalability considerations
- Integration points
- Refactoring opportunities
${complexity === 'complex' ? 'Consider enterprise-level concerns and long-term maintainability.' : ''}`,

      code_review: `As a Senior Code Reviewer, perform a comprehensive review focusing on:
- Code quality and maintainability
- Security vulnerabilities
- Performance implications
- Best practices adherence
- Documentation completeness
${complexity === 'complex' ? 'Consider architectural implications and system-wide impacts.' : ''}`,

      debugging: `As a Debugging Specialist, approach this systematically:
- Identify the specific error or issue
- Determine root cause through analysis
- Propose and validate solutions
- Suggest prevention strategies
- Provide testing approaches
${complexity === 'complex' ? 'Consider system-wide impacts and potential cascading effects.' : ''}`,

      optimization: `As a Performance Engineer, analyze for optimization opportunities:
- Performance bottlenecks identification
- Scalability constraints
- Resource utilization patterns
- Optimization strategies with impact estimates
- Monitoring and measurement approaches
${complexity === 'complex' ? 'Consider enterprise performance requirements and horizontal scaling.' : ''}`
    };

    return specializedPrompts[workType] || 'Provide expert-level assistance for this task.';
  }
}