#include <torch/torch.h>
#include <iostream>
#include <vector>
#include <random>

// Define a simple neural network
struct Net : torch::nn::Module {
    Net(int input_size, int hidden_size, int output_size) {
        // Register layers
        fc1 = register_module("fc1", torch::nn::Linear(input_size, hidden_size));
        fc2 = register_module("fc2", torch::nn::Linear(hidden_size, output_size));
        dropout = register_module("dropout", torch::nn::Dropout(0.2));
    }

    // Forward pass
    torch::Tensor forward(torch::Tensor x) {
        x = torch::relu(fc1->forward(x));
        x = dropout->forward(x);
        x = fc2->forward(x);
        return x;
    }

    torch::nn::Linear fc1{nullptr}, fc2{nullptr};
    torch::nn::Dropout dropout{nullptr};
};

class TrainingSession {
private:
    std::unique_ptr<Net> model;
    torch::optim::Adam optimizer;
    torch::Device device;
    int batch_size;
    double learning_rate;
    
public:
    TrainingSession(int input_size, int hidden_size, int output_size, 
                   double lr = 0.001, int batch_sz = 32)
        : model(std::make_unique<Net>(input_size, hidden_size, output_size))
        , optimizer(model->parameters(), torch::optim::AdamOptions(lr))
        , batch_size(batch_sz)
        , learning_rate(lr) {
        
        // Check for GPU availability
        if (torch::cuda::is_available()) {
            device = torch::Device(torch::kCUDA);
            std::cout << "Using CUDA device: " << torch::cuda::get_device_name(0) << std::endl;
        } else {
            device = torch::Device(torch::kCPU);
            std::cout << "Using CPU device" << std::endl;
        }
        
        model->to(device);
    }
    
    torch::Tensor create_batch(const std::vector<std::vector<float>>& data, 
                              const std::vector<std::vector<float>>& targets, 
                              int start_idx) {
        int current_batch_size = std::min(batch_size, static_cast<int>(data.size()) - start_idx);
        
        torch::Tensor input_tensor = torch::zeros({current_batch_size, static_cast<int>(data[0].size())});
        torch::Tensor target_tensor = torch::zeros({current_batch_size, static_cast<int>(targets[0].size())});
        
        for (int i = 0; i < current_batch_size; i++) {
            for (size_t j = 0; j < data[start_idx + i].size(); j++) {
                input_tensor[i][j] = data[start_idx + i][j];
            }
            for (size_t j = 0; j < targets[start_idx + i].size(); j++) {
                target_tensor[i][j] = targets[start_idx + i][j];
            }
        }
        
        return torch::cat({input_tensor.to(device), target_tensor.to(device)}, 1);
    }
    
    void train_epoch(const std::vector<std::vector<float>>& inputs,
                    const std::vector<std::vector<float>>& targets) {
        model->train();
        optimizer.zero_grad();
        
        int num_samples = inputs.size();
        int num_batches = (num_samples + batch_size - 1) / batch_size;
        
        double total_loss = 0.0;
        int total_samples = 0;
        
        for (int batch_idx = 0; batch_idx < num_batches; batch_idx++) {
            int start_idx = batch_idx * batch_size;
            int end_idx = std::min(start_idx + batch_size, num_samples);
            int current_batch_size = end_idx - start_idx;
            
            // Create batch tensors
            torch::Tensor input_tensor = torch::zeros({current_batch_size, static_cast<int>(inputs[0].size())});
            torch::Tensor target_tensor = torch::zeros({current_batch_size, static_cast<int>(targets[0].size())});
            
            for (int i = 0; i < current_batch_size; i++) {
                for (size_t j = 0; j < inputs[start_idx + i].size(); j++) {
                    input_tensor[i][j] = inputs[start_idx + i][j];
                }
                for (size_t j = 0; j < targets[start_idx + i].size(); j++) {
                    target_tensor[i][j] = targets[start_idx + i][j];
                }
            }
            
            input_tensor = input_tensor.to(device);
            target_tensor = target_tensor.to(device);
            
            // Forward pass
            torch::Tensor output = model->forward(input_tensor);
            torch::Tensor loss = torch::mse_loss(output, target_tensor);
            
            // Backward pass
            loss.backward();
            optimizer.step();
            
            total_loss += loss.item<double>() * current_batch_size;
            total_samples += current_batch_size;
        }
        
        double avg_loss = total_loss / total_samples;
        std::cout << "Training Loss: " << avg_loss << std::endl;
    }
    
    double validate(const std::vector<std::vector<float>>& inputs,
                   const std::vector<std::vector<float>>& targets) {
        model->eval();
        torch::NoGradGuard no_grad;
        
        int num_samples = inputs.size();
        torch::Tensor input_tensor = torch::zeros({num_samples, static_cast<int>(inputs[0].size())});
        torch::Tensor target_tensor = torch::zeros({num_samples, static_cast<int>(targets[0].size())});
        
        for (int i = 0; i < num_samples; i++) {
            for (size_t j = 0; j < inputs[i].size(); j++) {
                input_tensor[i][j] = inputs[i][j];
            }
            for (size_t j = 0; j < targets[i].size(); j++) {
                target_tensor[i][j] = targets[i][j];
            }
        }
        
        input_tensor = input_tensor.to(device);
        target_tensor = target_tensor.to(device);
        
        torch::Tensor output = model->forward(input_tensor);
        torch::Tensor loss = torch::mse_loss(output, target_tensor);
        
        return loss.item<double>();
    }
    
    void save_model(const std::string& filepath) {
        torch::save(model, filepath);
        std::cout << "Model saved to: " << filepath << std::endl;
    }
    
    void load_model(const std::string& filepath) {
        torch::load(model, filepath);
        model->to(device);
        std::cout << "Model loaded from: " << filepath << std::endl;
    }
    
    void train(int epochs, const std::vector<std::vector<float>>& train_inputs,
               const std::vector<std::vector<float>>& train_targets,
               const std::vector<std::vector<float>>& val_inputs = {},
               const std::vector<std::vector<float>>& val_targets = {}) {
        
        std::cout << "Starting training session..." << std::endl;
        std::cout << "Model Architecture:" << std::endl;
        std::cout << *model << std::endl;
        std::cout << "Number of parameters: " << count_parameters(*model) << std::endl;
        std::cout << "Training for " << epochs << " epochs" << std::endl;
        std::cout << "Batch size: " << batch_size << std::endl;
        std::cout << "Learning rate: " << learning_rate << std::endl;
        std::cout << "Device: " << device << std::endl;
        std::cout << "========================================" << std::endl;
        
        for (int epoch = 1; epoch <= epochs; epoch++) {
            std::cout << "Epoch " << epoch << "/" << epochs << ":" << std::endl;
            
            // Training
            train_epoch(train_inputs, train_targets);
            
            // Validation
            if (!val_inputs.empty()) {
                double val_loss = validate(val_inputs, val_targets);
                std::cout << "Validation Loss: " << val_loss << std::endl;
            }
            
            std::cout << "-----------------------------------" << std::endl;
            
            // Save checkpoint every 10 epochs
            if (epoch % 10 == 0) {
                std::string checkpoint_path = "model_epoch_" + std::to_string(epoch) + ".pt";
                save_model(checkpoint_path);
            }
        }
        
        std::cout << "Training completed!" << std::endl;
    }
    
    void predict(const std::vector<float>& input_data) {
        model->eval();
        torch::NoGradGuard no_grad;
        
        torch::Tensor input_tensor = torch::zeros({1, static_cast<int>(input_data.size())});
        for (size_t i = 0; i < input_data.size(); i++) {
            input_tensor[0][i] = input_data[i];
        }
        
        input_tensor = input_tensor.to(device);
        torch::Tensor output = model->forward(input_tensor);
        
        std::cout << "Prediction: ";
        for (int i = 0; i < output.size(1); i++) {
            std::cout << output[0][i].item<float>() << " ";
        }
        std::cout << std::endl;
    }
    
private:
    int count_parameters(const torch::nn::Module& model) {
        return std::accumulate(model.parameters().begin(), model.parameters().end(), 0,
            [](int sum, const torch::Tensor& param) {
                return sum + param.numel();
            });
    }
};

int main() {
    try {
        // Hyperparameters
        const int input_size = 10;
        const int hidden_size = 64;
        const int output_size = 1;
        const int epochs = 50;
        const double learning_rate = 0.001;
        const int batch_size = 32;
        
        // Create training session
        TrainingSession trainer(input_size, hidden_size, output_size, learning_rate, batch_size);
        
        // Generate sample training data
        std::cout << "Generating sample data..." << std::endl;
        const int num_train_samples = 1000;
        const int num_val_samples = 200;
        
        std::vector<std::vector<float>> train_inputs(num_train_samples, std::vector<float>(input_size));
        std::vector<std::vector<float>> train_targets(num_train_samples, std::vector<float>(output_size));
        std::vector<std::vector<float>> val_inputs(num_val_samples, std::vector<float>(input_size));
        std::vector<std::vector<float>> val_targets(num_val_samples, std::vector<float>(output_size));
        
        std::random_device rd;
        std::mt19937 gen(rd());
        std::uniform_real_distribution<float> dis(0.0f, 1.0f);
        
        // Generate training data (simple function: y = sum(x) * 0.5 + noise)
        for (int i = 0; i < num_train_samples; i++) {
            for (int j = 0; j < input_size; j++) {
                train_inputs[i][j] = dis(gen);
            }
            float target = 0.0f;
            for (int j = 0; j < input_size; j++) {
                target += train_inputs[i][j];
            }
            target = target * 0.5f + dis(gen) * 0.1f;  // Add some noise
            train_targets[i][0] = target;
        }
        
        // Generate validation data
        for (int i = 0; i < num_val_samples; i++) {
            for (int j = 0; j < input_size; j++) {
                val_inputs[i][j] = dis(gen);
            }
            float target = 0.0f;
            for (int j = 0; j < input_size; j++) {
                target += val_inputs[i][j];
            }
            target = target * 0.5f;
            val_targets[i][0] = target;
        }
        
        std::cout << "Training samples: " << num_train_samples << std::endl;
        std::cout << "Validation samples: " << num_val_samples << std::endl;
        
        // Train the model
        trainer.train(epochs, train_inputs, train_targets, val_inputs, val_targets);
        
        // Save final model
        trainer.save_model("final_model.pt");
        
        // Test prediction
        std::cout << "\nTesting prediction with sample input:" << std::endl;
        std::vector<float> test_input(input_size, 0.5f);
        trainer.predict(test_input);
        
        // Expected output should be around 2.5 (sum of 10 * 0.5 * 0.5)
        
    } catch (const std::exception& e) {
        std::cerr << "Error: " << e.what() << std::endl;
        return 1;
    }
    
    return 0;
}